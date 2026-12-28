import React from 'react';
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { loadFont as loadFraunces } from '@remotion/google-fonts/Fraunces';
import { loadFont as loadPlusJakartaSans } from '@remotion/google-fonts/PlusJakartaSans';

const { fontFamily: FRAUNCES_FONT } = loadFraunces('normal', {
  weights: ['600', '700'],
  subsets: ['latin', 'latin-ext'],
});
const { fontFamily: JAKARTA_FONT } = loadPlusJakartaSans('normal', {
  weights: ['500', '600', '700', '800'],
  subsets: ['latin', 'latin-ext'],
});

export const PEREZ_TOURS_PALETTE = {
  oceanNavy: '#0B2538',
  caribbeanTealDark: '#0F766E',
  caribbeanTeal: '#14B8A6',
  warmSand: '#FAF7F2',
  amber: '#F59E0B',
  white: '#FFFFFF',
} as const;

export interface ReelCaptionWord {
  text: string;
  startMs: number;
  endMs: number;
  timestampMs?: number;
  confidence?: number;
  pageBreakAfter?: boolean;
}

export interface PerezToursReelProps {
  videoSrc?: string;
  posterSrc?: string;
  badgeText?: string;
  overlayText1?: string;
  overlayText2?: string;
  overlayText3?: string;
  overlayCta?: string;
  endCardTitle?: string;
  endCardBookingUrl?: string;
  endCardWhatsapp?: string;
  hookText?: string;
  subText?: string;
  ctaText?: string;
  durationSec?: number;
  endCardDurationSec?: number;
  captions?: ReelCaptionWord[];
  renderMode?: 'reel' | 'cover';
}

interface CaptionPage {
  startMs: number;
  endMs: number;
  words: ReelCaptionWord[];
}

function buildCaptionPages(captions: ReelCaptionWord[], maxWordsPerPage = 6): CaptionPage[] {
  if (!Array.isArray(captions) || captions.length === 0) return [];
  const pages: CaptionPage[] = [];
  let bucket: ReelCaptionWord[] = [];

  for (const word of captions) {
    bucket.push(word);
    if (bucket.length >= maxWordsPerPage || word.pageBreakAfter) {
      pages.push({
        startMs: bucket[0].startMs,
        endMs: bucket[bucket.length - 1].endMs,
        words: bucket,
      });
      bucket = [];
    }
  }
  if (bucket.length > 0) {
    pages.push({
      startMs: bucket[0].startMs,
      endMs: bucket[bucket.length - 1].endMs,
      words: bucket,
    });
  }
  return pages;
}

export const PerezToursReel916: React.FC<PerezToursReelProps> = ({
  videoSrc = '',
  posterSrc = '',
  badgeText = 'PEREZ TOURS & TRANSFERS · PUERTO PLATA',
  overlayText1,
  overlayText2,
  overlayText3,
  overlayCta = 'Book your private excursion online',
  endCardTitle = 'Explore Puerto Plata With Carlos Perez',
  endCardBookingUrl = 'perez-tours.com/en/book',
  endCardWhatsapp = '+1 (809) 481 2250',
  hookText,
  subText,
  durationSec = 15,
  endCardDurationSec = 3,
  captions = [],
  renderMode = 'reel',
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const currentSec = frame / fps;
  const currentMs = currentSec * 1000;
  const totalSec = Math.max(durationSec, durationInFrames / fps);
  const activeSec = Math.max(3, totalSec - endCardDurationSec);

  const line1 = overlayText1 || hookText || 'Private Puerto Plata excursions with Carlos Perez';
  const line2 =
    overlayText2 || subText || 'Pickup at the main front gate of Amber Cove and Taino Bay';
  const line3 =
    overlayText3 || 'Certified park guides lead every waterfall and zipline adventure';

  const overlaySlides = [line1, line2, line3].filter((item) => Boolean(item && item.trim()));
  const perSlideSec = activeSec / Math.max(1, overlaySlides.length);
  const slideIndex =
    renderMode === 'cover'
      ? 0
      : Math.min(overlaySlides.length - 1, Math.max(0, Math.floor(currentSec / perSlideSec)));
  const activeOverlayText = overlaySlides[slideIndex] || line1;

  const isEndCard = renderMode !== 'cover' && currentSec >= activeSec;
  const endCardProgress = isEndCard
    ? spring({
        fps,
        frame: Math.max(0, frame - Math.round(activeSec * fps)),
        config: { damping: 18, stiffness: 130 },
      })
    : 0;

  const pages = buildCaptionPages(captions);
  const activeCaptionPage =
    renderMode === 'cover' || isEndCard
      ? null
      : pages.find((p) => currentMs >= p.startMs && currentMs <= p.endMs + 180) || null;

  const introScale = spring({
    fps,
    frame,
    config: { damping: 20, stiffness: 120 },
  });

  const endCardOpacity = interpolate(endCardProgress, [0, 1], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PEREZ_TOURS_PALETTE.oceanNavy,
        fontFamily: JAKARTA_FONT,
        color: PEREZ_TOURS_PALETTE.white,
        overflow: 'hidden',
      }}
    >
      {/* Blurred background layer */}
      <AbsoluteFill
        style={{
          opacity: 0.42,
          filter: 'blur(34px) saturate(1.15)',
          transform: 'scale(1.14)',
        }}
      >
        {videoSrc ? (
          <OffthreadVideo
            src={videoSrc}
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : posterSrc ? (
          <Img
            src={posterSrc}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              background: `radial-gradient(circle at 50% 35%, ${PEREZ_TOURS_PALETTE.caribbeanTealDark} 0%, ${PEREZ_TOURS_PALETTE.oceanNavy} 72%)`,
            }}
          />
        )}
      </AbsoluteFill>

      {/* Dark Ocean Navy vignette for readability */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(11,37,56,0.88) 0%, rgba(11,37,56,0.28) 24%, rgba(11,37,56,0.30) 72%, rgba(11,37,56,0.94) 100%)',
        }}
      />

      {/* Top brand badge */}
      <div
        style={{
          position: 'absolute',
          top: 96,
          left: 64,
          right: 64,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 18,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 26px',
            borderRadius: 999,
            backgroundColor: 'rgba(11, 37, 56, 0.86)',
            border: `2px solid ${PEREZ_TOURS_PALETTE.caribbeanTeal}`,
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.35)',
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: PEREZ_TOURS_PALETTE.amber,
            }}
          />
          <span
            style={{
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '0.09em',
              color: PEREZ_TOURS_PALETTE.warmSand,
              textTransform: 'uppercase',
            }}
          >
            {badgeText}
          </span>
        </div>

        {/* Dynamic headline card */}
        {!isEndCard && (
          <div
            style={{
              marginTop: 8,
              padding: '22px 32px',
              borderRadius: 24,
              backgroundColor: 'rgba(11, 37, 56, 0.82)',
              border: '1.5px solid rgba(20, 184, 166, 0.45)',
              textAlign: 'center',
              maxWidth: 940,
              transform: `scale(${0.96 + 0.04 * introScale})`,
            }}
          >
            <div
              style={{
                fontFamily: FRAUNCES_FONT,
                fontSize: 44,
                fontWeight: 700,
                lineHeight: 1.18,
                color: PEREZ_TOURS_PALETTE.warmSand,
              }}
            >
              {activeOverlayText}
            </div>
          </div>
        )}
      </div>

      {/* Center contain viewport with subtle Caribbean Teal + Amber brand border */}
      <div
        style={{
          position: 'absolute',
          top: 390,
          left: 54,
          right: 54,
          height: 1090,
          borderRadius: 34,
          padding: 4,
          background: `linear-gradient(145deg, ${PEREZ_TOURS_PALETTE.caribbeanTeal} 0%, ${PEREZ_TOURS_PALETTE.amber} 50%, ${PEREZ_TOURS_PALETTE.caribbeanTealDark} 100%)`,
          boxShadow: '0 26px 64px rgba(0, 0, 0, 0.52)',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 30,
            overflow: 'hidden',
            backgroundColor: 'rgba(11, 37, 56, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {videoSrc ? (
            <OffthreadVideo
              src={videoSrc}
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />
          ) : posterSrc ? (
            <Img
              src={posterSrc}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />
          ) : (
            <div
              style={{
                fontFamily: FRAUNCES_FONT,
                fontSize: 42,
                color: PEREZ_TOURS_PALETTE.warmSand,
                textAlign: 'center',
                padding: 48,
              }}
            >
              Perez Tours &amp; Transfers · Puerto Plata
            </div>
          )}
        </div>
      </div>

      {/* Clean subtitles / captions */}
      {activeCaptionPage && (
        <div
          style={{
            position: 'absolute',
            bottom: 260,
            left: 72,
            right: 72,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              padding: '18px 28px',
              borderRadius: 20,
              backgroundColor: 'rgba(11, 37, 56, 0.90)',
              border: `1.5px solid ${PEREZ_TOURS_PALETTE.caribbeanTeal}`,
              boxShadow: '0 14px 32px rgba(0, 0, 0, 0.45)',
              textAlign: 'center',
              fontSize: 34,
              fontWeight: 700,
              lineHeight: 1.3,
            }}
          >
            {activeCaptionPage.words.map((w, idx) => {
              const isActiveWord = currentMs >= w.startMs && currentMs <= w.endMs + 80;
              return (
                <span
                  key={`${w.startMs}-${idx}`}
                  style={{
                    color: isActiveWord
                      ? PEREZ_TOURS_PALETTE.amber
                      : PEREZ_TOURS_PALETTE.white,
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom CTA pill during active video */}
      {!isEndCard && (
        <div
          style={{
            position: 'absolute',
            bottom: 112,
            left: 64,
            right: 64,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div
            style={{
              padding: '16px 34px',
              borderRadius: 999,
              backgroundColor: PEREZ_TOURS_PALETTE.caribbeanTealDark,
              border: `2px solid ${PEREZ_TOURS_PALETTE.caribbeanTeal}`,
              color: PEREZ_TOURS_PALETTE.white,
              fontSize: 27,
              fontWeight: 700,
              boxShadow: '0 12px 30px rgba(0, 0, 0, 0.4)',
            }}
          >
            {overlayCta}
          </div>
          <div
            style={{
              fontSize: 23,
              fontWeight: 600,
              color: PEREZ_TOURS_PALETTE.warmSand,
              opacity: 0.94,
            }}
          >
            {endCardBookingUrl} · WhatsApp {endCardWhatsapp}
          </div>
        </div>
      )}

      {/* END_CARD closing overlay */}
      {isEndCard && (
        <AbsoluteFill
          style={{
            opacity: endCardOpacity,
            backgroundColor: 'rgba(11, 37, 56, 0.95)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '120px 72px',
          }}
        >
          <div
            style={{
              width: '100%',
              borderRadius: 40,
              padding: '68px 54px',
              backgroundColor: PEREZ_TOURS_PALETTE.warmSand,
              color: PEREZ_TOURS_PALETTE.oceanNavy,
              border: `4px solid ${PEREZ_TOURS_PALETTE.caribbeanTeal}`,
              boxShadow: '0 30px 80px rgba(0, 0, 0, 0.55)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 28,
              transform: `translateY(${(1 - endCardProgress) * 32}px)`,
            }}
          >
            <div
              style={{
                display: 'flex',
                gap: 10,
                fontSize: 38,
                color: PEREZ_TOURS_PALETTE.amber,
              }}
            >
              <span>★</span>
              <span>★</span>
              <span>★</span>
              <span>★</span>
              <span>★</span>
            </div>

            <div
              style={{
                fontSize: 23,
                fontWeight: 800,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: PEREZ_TOURS_PALETTE.caribbeanTealDark,
              }}
            >
              Perez Tours &amp; Transfers · Puerto Plata
            </div>

            <div
              style={{
                fontFamily: FRAUNCES_FONT,
                fontSize: 56,
                fontWeight: 700,
                lineHeight: 1.15,
                color: PEREZ_TOURS_PALETTE.oceanNavy,
              }}
            >
              {endCardTitle}
            </div>

            <div
              style={{
                width: '100%',
                padding: '24px 32px',
                borderRadius: 24,
                backgroundColor: PEREZ_TOURS_PALETTE.oceanNavy,
                color: PEREZ_TOURS_PALETTE.white,
                border: `2px solid ${PEREZ_TOURS_PALETTE.caribbeanTeal}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <span
                style={{
                  fontSize: 22,
                  fontWeight: 600,
                  color: PEREZ_TOURS_PALETTE.caribbeanTeal,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                }}
              >
                Direct Online Booking
              </span>
              <span
                style={{
                  fontSize: 36,
                  fontWeight: 800,
                  color: PEREZ_TOURS_PALETTE.white,
                }}
              >
                {endCardBookingUrl}
              </span>
            </div>

            <div
              style={{
                width: '100%',
                padding: '22px 32px',
                borderRadius: 24,
                backgroundColor: PEREZ_TOURS_PALETTE.caribbeanTealDark,
                color: PEREZ_TOURS_PALETTE.white,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <span
                style={{
                  fontSize: 21,
                  fontWeight: 600,
                  color: PEREZ_TOURS_PALETTE.warmSand,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                }}
              >
                WhatsApp Concierge · Carlos Perez
              </span>
              <span
                style={{
                  fontSize: 36,
                  fontWeight: 800,
                  color: PEREZ_TOURS_PALETTE.white,
                }}
              >
                {endCardWhatsapp}
              </span>
            </div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
