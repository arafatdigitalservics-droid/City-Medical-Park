import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
}

const DEFAULT_CLINIC_EMAIL = 'cmp.doha3@gmail.com';
const DEFAULT_CLINIC_NAME = 'City Medical Park';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const firebaseConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(
  fs.readFileSync(firebaseConfigPath, 'utf8')
) as FirebaseAppletConfig;

const notifyRateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests = 10, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const existing = notifyRateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    notifyRateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxRequests) {
    return false;
  }
  existing.count += 1;
  return true;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripControlChars(value: string): string {
  return value.replace(/[\r\n\t]+/g, ' ').trim();
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser | null> {
  if (!idToken || idToken.length > 4096) {
    return null;
  }
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        firebaseConfig.apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) {
      return null;
    }
    const payload = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string; disabled?: boolean }>;
    };
    const user = payload.users?.[0];
    if (!user?.localId || user.disabled) {
      return null;
    }
    return {
      uid: user.localId,
      email: user.email || '',
    };
  } catch {
    return null;
  }
}

async function resolveVerifiedClinicTarget(): Promise<{
  email: string;
  clinicName: string;
}> {
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseConfig.projectId
    )}/databases/${encodeURIComponent(
      firebaseConfig.firestoreDatabaseId
    )}/documents/clinicSettings/main`;
    const res = await fetch(url);
    if (!res.ok) {
      return { email: DEFAULT_CLINIC_EMAIL, clinicName: DEFAULT_CLINIC_NAME };
    }
    const doc = (await res.json()) as {
      fields?: {
        email?: { stringValue?: string };
        clinicName?: { stringValue?: string };
      };
    };
    const rawEmail = doc.fields?.email?.stringValue?.trim() || '';
    const lowerEmail = rawEmail.toLowerCase();
    const resolvedEmail =
      rawEmail &&
      lowerEmail !== 'care@citymedicalpark.qa' &&
      lowerEmail !== 'citymp@gmail.com' &&
      EMAIL_REGEX.test(rawEmail)
        ? rawEmail
        : DEFAULT_CLINIC_EMAIL;
    const clinicName = doc.fields?.clinicName?.stringValue?.trim() || DEFAULT_CLINIC_NAME;
    return { email: resolvedEmail, clinicName };
  } catch {
    return { email: DEFAULT_CLINIC_EMAIL, clinicName: DEFAULT_CLINIC_NAME };
  }
}

async function createApp(): Promise<express.Express> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  });

  app.post('/api/contact-notify', async (req: Request, res: Response) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');

    const authHeader = req.headers.authorization || '';
    const tokenMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!tokenMatch) {
      res.status(401).json({ error: 'Authentication token required.' });
      return;
    }

    const verifiedUser = await verifyFirebaseIdToken(tokenMatch[1].trim());
    if (!verifiedUser) {
      res.status(401).json({ error: 'Invalid or expired authentication token.' });
      return;
    }

    if (!checkRateLimit(verifiedUser.uid)) {
      res.status(429).json({ error: 'Too many notification requests. Please try again later.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }

    const cleanName = typeof body.name === 'string' ? stripControlChars(body.name).slice(0, 120) : '';
    const cleanEmail =
      typeof body.email === 'string' ? stripControlChars(body.email).slice(0, 150) : '';
    const cleanPhone =
      typeof body.phone === 'string' ? stripControlChars(body.phone).slice(0, 40) : '';
    const cleanSubject =
      typeof body.subject === 'string' ? stripControlChars(body.subject).slice(0, 160) : '';
    const cleanMessage =
      typeof body.message === 'string' ? body.message.trim().slice(0, 1500) : '';
    const cleanMessageId =
      typeof body.messageId === 'string' && /^[a-zA-Z0-9_-]{4,64}$/.test(body.messageId)
        ? body.messageId
        : 'direct';

    if (
      cleanName.length < 2 ||
      !EMAIL_REGEX.test(cleanEmail) ||
      cleanSubject.length < 2 ||
      cleanMessage.length < 5
    ) {
      res.status(400).json({ error: 'Invalid contact inquiry fields.' });
      return;
    }

    const target = await resolveVerifiedClinicTarget();
    const resendApiKey = process.env.RESEND_API_KEY?.trim();

    if (!resendApiKey) {
      res.json({
        ok: true,
        delivered: false,
        reason: 'email_provider_not_configured',
        recipient: target.email,
      });
      return;
    }

    const fromAddress =
      process.env.RESEND_FROM_EMAIL?.trim() || `${target.clinicName} <onboarding@resend.dev>`;

    const textBody = [
      `New contact inquiry submitted on ${target.clinicName}`,
      `Reference ID: ${cleanMessageId}`,
      `From: ${cleanName} <${cleanEmail}>`,
      cleanPhone ? `Phone: ${cleanPhone}` : null,
      `Subject: ${cleanSubject}`,
      '',
      cleanMessage,
    ]
      .filter((line): line is string => line !== null)
      .join('\n');

    const htmlBody = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0f172a; line-height: 1.5; max-width: 600px;">
        <h2 style="margin: 0 0 12px; color: #0369a1;">New Inquiry · ${escapeHtml(target.clinicName)}</h2>
        <p style="margin: 0 0 12px; font-size: 13px; color: #475569;">Reference ID: <code>${escapeHtml(cleanMessageId)}</code></p>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 14px;">
          <tr><td style="padding: 6px 0; color: #64748b; width: 110px;">Name</td><td style="padding: 6px 0; font-weight: 600;">${escapeHtml(cleanName)}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;">Email</td><td style="padding: 6px 0;">${escapeHtml(cleanEmail)}</td></tr>
          ${cleanPhone ? `<tr><td style="padding: 6px 0; color: #64748b;">Phone</td><td style="padding: 6px 0;">${escapeHtml(cleanPhone)}</td></tr>` : ''}
          <tr><td style="padding: 6px 0; color: #64748b;">Subject</td><td style="padding: 6px 0;">${escapeHtml(cleanSubject)}</td></tr>
        </table>
        <div style="padding: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; white-space: pre-wrap; font-size: 14px;">${escapeHtml(cleanMessage)}</div>
      </div>
    `.trim();

    try {
      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [target.email],
          reply_to: cleanEmail,
          subject: `[${target.clinicName} Inquiry] ${cleanSubject}`,
          text: textBody,
          html: htmlBody,
        }),
      });

      if (!emailRes.ok) {
        res.json({
          ok: true,
          delivered: false,
          reason: 'email_provider_error',
          recipient: target.email,
        });
        return;
      }

      res.json({
        ok: true,
        delivered: true,
        recipient: target.email,
      });
    } catch {
      res.json({
        ok: true,
        delivered: false,
        reason: 'email_provider_error',
        recipient: target.email,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

const port = Number(process.env.PORT) || 3000;
createApp()
  .then((app) => {
    app.listen(port, '0.0.0.0', () => {
      console.log(`Server listening on http://0.0.0.0:${port}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
