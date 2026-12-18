import React, { Suspense, lazy } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Compass, ScanLine } from 'lucide-react';
import {
  ASSETS,
  DEMO_MARKETPLACE_LISTINGS,
  FEATURED_TRANSFORMATIONS,
  SUSTAINABILITY_STORIES,
} from '../data/demoData';
import { MediaFrame } from '../components/MediaFrame';
import { useNuvora } from '../context/NuvoraContext';

const HeroScene3D = lazy(() =>
  import('../components/HeroScene3D').then((m) => ({ default: m.HeroScene3D }))
);

const HOW_IT_WORKS = [
  { step: '01', title: 'Discover', detail: 'Snap a photo or describe an item you are ready to replace or discard.' },
  { step: '02', title: 'Analyze', detail: 'Gemini vision identifies likely materials, visible wear, and reuse potential.' },
  { step: '03', title: 'Reimagine', detail: 'Generate five or more practical second-life concepts with costs and steps.' },
  { step: '04', title: 'Transform', detail: 'Follow clear tool lists, repair guides, and safety precautions to rebuild.' },
  { step: '05', title: 'Reuse', detail: 'Pass items forward through the marketplace, donation hubs, or clean recycling.' },
];

const DEMO_IMPACT_METRICS = [
  { label: 'Objects reimagined (demo)', value: '12,480', unit: 'items' },
  { label: 'Estimated waste diverted (demo)', value: '28.4', unit: 'metric tons' },
  { label: 'Community repair plans (demo)', value: '6,910', unit: 'guides' },
  { label: 'Active local listings (demo)', value: '1,340', unit: 'items' },
];

export const LandingPage: React.FC = () => {
  const { navigateTo, profile } = useNuvora();

  return (
    <div className="w-full">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-white/10 min-h-[600px] lg:min-h-[680px] flex items-center">
        {/* Background studio image with deep forest scrim */}
        <div className="absolute inset-0">
          <img
            src={ASSETS.hero}
            alt="Circular economy design studio with reclaimed oak furniture and recycled glass vessels"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-28"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060c09] via-[#060c09]/88 to-[#060c09]/55" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070d0b] via-transparent to-[#070d0b]/50" />
        </div>

        {/* Interactive 3D WebGL background layer */}
        <div className="absolute inset-0 hidden md:block">
          <Suspense fallback={null}>
            <HeroScene3D reducedMotion={profile.reducedMotion} />
          </Suspense>
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-10 py-20 lg:py-28 w-full">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl"
          >
            <p className="text-sm text-emerald-300 font-medium mb-4">
              NUVORA AI · A New Life for Everything
            </p>
            <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl leading-[1.06] text-white mb-6">
              Every Object Has a Future.
              <br />
              Discover Its Next Life.
            </h1>
            <p className="text-base sm:text-lg text-[#b8c5bf] leading-relaxed max-w-xl mb-9">
              Meet the intelligence that transforms unwanted objects into new possibilities—from
              creative upcycling and step-by-step repair to local reuse and responsible recycling.
            </p>
            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => navigateTo('intelligence')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-emerald-500 text-[#050b09] text-sm font-semibold hover:bg-emerald-400 transition-colors whitespace-nowrap"
              >
                <ScanLine className="w-4 h-4" />
                Discover Your Object
              </button>
              <button
                type="button"
                onClick={() => navigateTo('universe')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0d1914]/90 border border-white/15 text-white text-sm font-medium hover:bg-[#13261e] transition-colors whitespace-nowrap"
              >
                <Compass className="w-4 h-4 text-emerald-300" />
                Explore Nuvora Universe
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* A. THE PROBLEM & B. THE SOLUTION */}
      <section className="max-w-6xl mx-auto px-6 lg:px-10 py-20 lg:py-24 border-b border-white/10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-stretch">
          <div className="flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#8f9e97] mb-3">01. The problem</p>
              <h2 className="font-display font-semibold text-2xl sm:text-3xl text-white mb-4">
                Useful materials are discarded simply because we cannot see what else they could become.
              </h2>
              <p className="text-sm sm:text-base text-[#a2b2ab] leading-relaxed">
                Solid timber chairs with one loose dowel, thick ribbed glass bottles, sturdy cotton
                denim, and repairable brass lamps leave homes every day. Without fast guidance on
                repairability, creative reuse, or nearby drop-offs, throwing away feels easier than
                giving objects a second chapter.
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between lg:border-l lg:border-white/10 lg:pl-14">
            <div>
              <p className="text-xs font-medium text-emerald-300 mb-3">02. The NUVORA solution</p>
              <h2 className="font-display font-semibold text-2xl sm:text-3xl text-white mb-4">
                One intelligent ecosystem connecting vision, design, repair, and local exchange.
              </h2>
              <p className="text-sm sm:text-base text-[#a2b2ab] leading-relaxed mb-6">
                Upload a photograph once. NUVORA AI inspects visible materials, outlines honest
                safety limits, builds practical DIY transformation blueprints, evaluates repair vs.
                replacement trade-offs, and connects you directly to reuse and donation paths.
              </p>
              <button
                type="button"
                onClick={() => navigateTo('generator')}
                className="inline-flex items-center gap-2 text-sm font-medium text-emerald-300 hover:text-emerald-200 transition-colors"
              >
                Open Second-Life Generator
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* C. HOW IT WORKS */}
      <section className="max-w-6xl mx-auto px-6 lg:px-10 py-20 border-b border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-xs font-medium text-[#8f9e97] mb-2">How it works</p>
            <h2 className="font-display font-semibold text-3xl text-white">
              From unwanted object to second life
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="border-t border-white/15 pt-5 flex flex-col gap-2"
            >
              <span className="font-mono text-xs text-emerald-300 tabular-nums">{item.step}</span>
              <h3 className="font-display font-semibold text-lg text-white">{item.title}</h3>
              <p className="text-sm text-[#9fb0a8] leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* D. FEATURED TRANSFORMATIONS */}
      <section className="max-w-6xl mx-auto px-6 lg:px-10 py-20 border-b border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-[#8f9e97] mb-2">Featured transformations</p>
            <h2 className="font-display font-semibold text-3xl text-white">
              What discarded materials can become
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('generator')}
            className="text-sm text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            Try the generator
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {FEATURED_TRANSFORMATIONS.map((item) => (
            <article
              key={item.id}
              className="group nuvora-surface rounded-2xl overflow-hidden flex flex-col"
            >
              <MediaFrame
                src={item.imageUrl}
                alt={item.after}
                aspectClass="aspect-[4/3]"
                className="w-full"
              />
              <div className="p-6 flex flex-col flex-1">
                <p className="text-xs text-[#8f9e97] mb-2">
                  {item.material} · {item.time} · Est. {item.cost}
                </p>
                <h3 className="font-display font-semibold text-xl text-white mb-1.5">
                  {item.after}
                </h3>
                <p className="text-xs text-emerald-300/90 mb-3">
                  From: {item.before}
                </p>
                <p className="text-sm text-[#a2b2ab] leading-relaxed">{item.summary}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* E. IMPACT STATISTICS (explicitly labelled demonstration metrics) */}
      <section className="max-w-6xl mx-auto px-6 lg:px-10 py-16 border-b border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
          <h2 className="font-display font-semibold text-2xl text-white">
            Circular impact overview
          </h2>
          <p className="text-xs text-[#8f9e97]">
            Demonstration figures shown for platform preview · Personal tracking appears in your dashboard
          </p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
          {DEMO_IMPACT_METRICS.map((stat) => (
            <div key={stat.label} className="border-t border-emerald-500/35 pt-4">
              <div className="font-display font-bold text-3xl sm:text-4xl text-white tabular-nums">
                {stat.value}
              </div>
              <p className="text-xs text-emerald-300/85 mt-1">{stat.unit}</p>
              <p className="text-xs text-[#8f9e97] mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* F. COMMUNITY MARKETPLACE PREVIEW */}
      <section className="max-w-6xl mx-auto px-6 lg:px-10 py-20 border-b border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-[#8f9e97] mb-2">Community marketplace</p>
            <h2 className="font-display font-semibold text-3xl text-white">
              Second-life goods ready for local reuse
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('marketplace')}
            className="text-sm text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            Browse all listings
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {DEMO_MARKETPLACE_LISTINGS.slice(0, 3).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo('marketplace')}
              className="text-left nuvora-surface rounded-2xl overflow-hidden hover:border-emerald-400/40 transition-colors flex flex-col"
            >
              <MediaFrame src={item.imageUrl} alt={item.title} aspectClass="aspect-[4/3]" />
              <div className="p-5">
                <p className="text-xs text-[#8f9e97] mb-1.5">
                  {item.category} · {item.location} · Demo listing
                </p>
                <h3 className="font-display font-semibold text-base text-white mb-2 line-clamp-1">
                  {item.title}
                </h3>
                <p className="font-mono text-sm font-medium text-emerald-300 tabular-nums">
                  {item.isFree ? 'Free' : `$${item.priceUsd}`}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* G. SUSTAINABILITY STORIES */}
      <section className="max-w-6xl mx-auto px-6 lg:px-10 py-20 border-b border-white/10">
        <div className="mb-10">
          <p className="text-xs font-medium text-[#8f9e97] mb-2">Sustainability stories · Illustrative examples</p>
          <h2 className="font-display font-semibold text-3xl text-white">
            How makers put circular ideas into practice
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {SUSTAINABILITY_STORIES.map((story) => (
            <figure
              key={story.id}
              className="border-t border-white/15 pt-5 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-xs text-emerald-300 mb-3">{story.tag}</p>
                <blockquote className="text-sm text-[#d6e1dc] leading-relaxed mb-4">
                  “{story.quote}”
                </blockquote>
                <p className="text-xs text-[#8f9e97] leading-relaxed">{story.outcome}</p>
              </div>
              <figcaption className="text-xs">
                <div className="font-medium text-white">{story.name}</div>
                <div className="text-[#8f9e97]">
                  {story.role} · {story.location}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* H. FINAL CTA */}
      <section className="max-w-6xl mx-auto px-6 lg:px-10 py-24 text-center">
        <h2 className="font-display font-bold text-3xl sm:text-5xl text-white mb-5 max-w-2xl mx-auto">
          Give Your Objects Another Tomorrow.
        </h2>
        <p className="text-base text-[#a2b2ab] max-w-xl mx-auto mb-8">
          Upload your first photo to inspect materials, uncover creative upcycling ideas, and track
          your environmental contribution.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={() => navigateTo('intelligence')}
            className="px-7 py-3.5 rounded-lg bg-emerald-500 text-[#050b09] text-sm font-semibold hover:bg-emerald-400 transition-colors whitespace-nowrap"
          >
            Start Scanning
          </button>
          <button
            type="button"
            onClick={() => navigateTo('assistant')}
            className="px-7 py-3.5 rounded-lg border border-white/15 text-white text-sm font-medium hover:bg-white/5 transition-colors whitespace-nowrap"
          >
            Ask AI Assistant
          </button>
        </div>
      </section>
    </div>
  );
};
