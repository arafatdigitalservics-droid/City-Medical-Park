import React, { useState } from 'react';
import { ArrowUpRight, Calendar, Stethoscope } from 'lucide-react';
import {
  HOSPITAL_INSTAGRAM_UPDATES,
  HospitalGalleryPost,
  VERIFIED_SOCIAL_PROFILES,
} from '../data/defaultClinicData';
import { FacebookIcon, InstagramIcon } from './SocialIcons';

const GalleryTile: React.FC<{ post: HospitalGalleryPost; instagramUrl: string }> = ({
  post,
  instagramUrl,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <a
      href={instagramUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${post.title} — View on City Medical Park Instagram`}
      className="group relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
    >
      {!imgFailed ? (
        <img
          src={post.imageSrc}
          alt={post.imageAlt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105 ${
            post.isPortrait ? 'object-top' : 'object-center'
          }`}
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-sky-50 via-white to-teal-50 flex flex-col items-center justify-center p-4 text-center">
          <Stethoscope className="w-7 h-7 text-sky-700 mb-2" />
          <p className="font-display text-xs font-semibold text-slate-800">{post.title}</p>
        </div>
      )}

      {/* Measured contrast scrim for legible overlay text */}
      <div
        className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/35 to-transparent flex flex-col justify-between p-4"
        aria-hidden="true"
      >
        <div className="flex justify-end">
          <span className="w-8 h-8 rounded-lg bg-slate-950/60 backdrop-blur-sm border border-white/20 text-white flex items-center justify-center group-hover:bg-sky-700 transition-colors">
            <InstagramIcon className="w-4 h-4" />
          </span>
        </div>
        <div>
          <p className="text-[11px] font-medium text-teal-300 truncate">{post.category}</p>
          <p className="font-display text-sm font-semibold text-white leading-snug mt-0.5 line-clamp-2">
            {post.title}
          </p>
        </div>
      </div>
    </a>
  );
};

export const SocialMediaShowcase: React.FC = () => {
  const { instagram, facebook } = VERIFIED_SOCIAL_PROFILES;

  return (
    <section className="py-16 lg:py-20 bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Follow Us Cards */}
        <div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-9">
            <div>
              <p className="text-xs font-medium text-teal-700 mb-2">Follow Us</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Connect with City Medical Park
              </h2>
              <p className="mt-2 text-base text-slate-600 max-w-2xl">
                Stay informed on specialist visiting hours, seasonal preventive screenings, and
                daily clinic highlights across our official channels.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Instagram Follow Card */}
            <a
              href={instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group bg-slate-50 border border-slate-200 rounded-xl p-7 flex flex-col justify-between hover:border-sky-300 hover:bg-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-lg bg-white border border-slate-200 text-rose-600 flex items-center justify-center shrink-0">
                      <InstagramIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-display text-lg font-semibold text-slate-900">
                        {instagram.platform}
                      </p>
                      <p className="text-xs font-mono text-slate-500">{instagram.handle}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-sky-700 transition-colors shrink-0" />
                </div>
                <p className="mt-4 text-sm text-slate-600 leading-relaxed">{instagram.summary}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-200/80 flex items-center justify-between text-sm font-semibold text-sky-700 group-hover:text-sky-900">
                <span>Follow on Instagram</span>
                <span className="text-xs font-normal text-slate-500">Opens in new tab</span>
              </div>
            </a>

            {/* Facebook Follow Card */}
            <a
              href={facebook.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group bg-slate-50 border border-slate-200 rounded-xl p-7 flex flex-col justify-between hover:border-sky-300 hover:bg-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-lg bg-white border border-slate-200 text-sky-700 flex items-center justify-center shrink-0">
                      <FacebookIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-display text-lg font-semibold text-slate-900">
                        {facebook.platform}
                      </p>
                      <p className="text-xs font-medium text-slate-500">{facebook.handle}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-sky-700 transition-colors shrink-0" />
                </div>
                <p className="mt-4 text-sm text-slate-600 leading-relaxed">{facebook.summary}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-200/80 flex items-center justify-between text-sm font-semibold text-sky-700 group-hover:text-sky-900">
                <span>Follow on Facebook</span>
                <span className="text-xs font-normal text-slate-500">Opens in new tab</span>
              </div>
            </a>
          </div>
        </div>

        {/* Instagram Gallery Section */}
        <div className="pt-10 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-teal-700 mb-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>Clinic Highlights &amp; Updates</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{instagram.handle}</span>
              </div>
              <h3 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                Inside City Medical Park on Instagram
              </h3>
            </div>
            <a
              href={instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-300 bg-white text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <InstagramIcon className="w-4 h-4 text-rose-600" />
              View Instagram Gallery
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-500" />
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {HOSPITAL_INSTAGRAM_UPDATES.map((post) => (
              <GalleryTile key={post.id} post={post} instagramUrl={instagram.url} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
