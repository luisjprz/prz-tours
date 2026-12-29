import React from 'react';
import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  TransitionSeries,
  linearTiming,
  type TransitionPresentation,
} from '@remotion/transitions';
import { slide } from '@remotion/transitions/slide';
import { wipe } from '@remotion/transitions/wipe';
import { loadFont as loadFraunces } from '@remotion/google-fonts/Fraunces';
import { loadFont as loadPlusJakartaSans } from '@remotion/google-fonts/PlusJakartaSans';

const { fontFamily: FRAUNCES_FONT } = loadFraunces('normal', {
  weights: ['700', '800'],
  subsets: ['latin', 'latin-ext'],
});
const { fontFamily: JAKARTA_FONT } = loadPlusJakartaSans('normal', {
  weights: ['600', '700', '800'],
  subsets: ['latin', 'latin-ext'],
});

export const PALETTE = {
  navy: '#0B2538',
  navyDeep: '#061622',
  tealDark: '#0F766E',
  teal: '#14B8A6',
  sand: '#FAF7F2',
  amber: '#F59E0B',
  white: '#FFFFFF',
} as const;

// 9:16 symmetric safe zones (1080x1920): >= 180px top, >= 280px bottom (y <= 1640), 140px left & right (width 800px centered at x=540px)
const SAFE = {
  top: 198,
  bottom: 390,
  left: 140,
  right: 140,
  overlayLeft: 140,
  overlayWidth: 800,
} as const;

export interface V3Scene {
  src: string;
  mode: 'cover' | 'polaroid';
  durationInFrames: number;
  panX?: number; // px horizontal drift for cover shots (-40..40)
  zoomFrom?: number;
  zoomTo?: number;
  objectPosition?: string;
  tiltFrom?: number; // deg for polaroid tilt (-1.6..1.6)
  polaroidAspect?: string;
  polaroidFit?: 'cover' | 'contain';
  polaroidTop?: number;
  locationLabel?: string;
  polaroidCaption?: string;
  transition?: 'slideLeft' | 'slideUp' | 'wipeRight' | 'wipeLeft';
}

export interface V3CaptionWord {
  text: string;
  startSec: number;
  endSec: number;
  accent?: 'amber' | 'teal';
}

export interface V3CaptionGroup {
  startSec: number;
  endSec: number;
  words: V3CaptionWord[];
}

export interface V3Chip {
  text: string;
  startSec: number;
  endSec: number;
  accent: 'amber' | 'teal';
  icon?: 'gate' | 'clock' | 'tag' | 'check' | 'plane' | 'shield';
}

export interface PerezToursReelV3Props {
  logoSrc: string;
  locationTag: string;
  hookText: string;
  hookDurationSec?: number;
  hookPosition?: 'top' | 'bottom';
  hookTop?: number;
  hookFontSize?: number;
  allowCaptionsDuringHook?: boolean;
  scenes: V3Scene[];
  captions: V3CaptionGroup[];
  chips: V3Chip[];
  endCardDurationSec?: number;
  endCardHeadline: string;
  endCardSubline: string;
  endCardCtaLabel: string;
  endCardUrl: string;
  totalFrames: number;
  renderMode?: 'reel' | 'cover';
}

function easeInOutSin(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 0.5 - 0.5 * Math.cos(Math.PI * c);
}

const SceneVisual: React.FC<{ scene: V3Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = Math.max(1, scene.durationInFrames);
  const progress = easeInOutSin(frame / Math.max(1, dur - 1));

  if (scene.mode === 'cover') {
    const z0 = scene.zoomFrom ?? 1.03;
    const z1 = scene.zoomTo ?? 1.1;
    const scale = z0 + (z1 - z0) * progress;
    const tx = (scene.panX ?? 0) * (progress - 0.5);

    return (
      <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: PALETTE.navyDeep }}>
        <Img
          src={scene.src}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: scene.objectPosition ?? 'center center',
            transform: `scale(${scale}) translateX(${tx}px)`,
            filter: 'saturate(1.08) contrast(1.05)',
          }}
        />
        {/* Clean editorial top & bottom gradients for top hook and lower captions */}
        <AbsoluteFill
          style={{
            background:
              'linear-gradient(180deg, rgba(6,22,34,0.52) 0%, rgba(6,22,34,0.28) 22%, rgba(6,22,34,0) 38%, rgba(6,22,34,0) 58%, rgba(11,37,56,0.84) 100%)',
          }}
        />
      </AbsoluteFill>
    );
  }

  // Editorial Polaroid frame for wide group selfies & landscape photos (zero face/helmet cropping!)
  const enter = spring({
    fps,
    frame,
    config: { damping: 16, stiffness: 120, mass: 0.9 },
  });
  const startTilt = Math.max(-1.6, Math.min(1.6, scene.tiltFrom ?? -1.5));
  const tilt = interpolate(enter, [0, 1], [startTilt, 0]);
  const scale = interpolate(enter, [0, 1], [0.92, 1]);
  const driftY = Math.sin(progress * Math.PI) * -6;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: PALETTE.navy }}>
      {/* Vibrant warm-blurred full-bleed backdrop */}
      <Img
        src={scene.src}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: 'scale(1.22)',
          filter: 'blur(38px) saturate(1.25) brightness(0.68)',
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(11,37,56,0.45) 0%, rgba(11,37,56,0.18) 38%, rgba(11,37,56,0.78) 100%)',
        }}
      />

      {/* Dynamic Polaroid card symmetrically centered inside safe zone (x: 140..940, width 800px) */}
      <div
        style={{
          position: 'absolute',
          top: scene.polaroidTop ?? 312,
          left: SAFE.left,
          width: SAFE.overlayWidth,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transform: `translateY(${driftY}px) rotate(${tilt}deg) scale(${scale})`,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            backgroundColor: PALETTE.sand,
            padding: '18px 18px 56px 18px',
            borderRadius: 18,
            boxShadow:
              '0 32px 72px rgba(6,22,34,0.58), 0 10px 24px rgba(6,22,34,0.32)',
          }}
        >
          <div
            style={{
              width: '100%',
              borderRadius: 10,
              overflow: 'hidden',
              backgroundColor: PALETTE.navyDeep,
              aspectRatio: scene.polaroidAspect ?? '4 / 3',
            }}
          >
            <Img
              src={scene.src}
              style={{
                width: '100%',
                height: '100%',
                objectFit: scene.polaroidFit ?? 'cover',
                objectPosition: scene.objectPosition ?? 'center 25%',
                filter: 'saturate(1.08) contrast(1.04)',
              }}
            />
          </div>
          {scene.polaroidCaption ? (
            <div
              style={{
                position: 'absolute',
                left: 28,
                right: 28,
                bottom: 14,
                textAlign: 'center',
                fontFamily: FRAUNCES_FONT,
                fontSize: 26,
                fontWeight: 700,
                color: PALETTE.navy,
                letterSpacing: '-0.01em',
                whiteSpace: 'nowrap',
              }}
            >
              {scene.polaroidCaption}
            </div>
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const EndCardV3: React.FC<{
  logoSrc: string;
  headline: string;
  subline: string;
  ctaLabel: string;
  url: string;
}> = ({ logoSrc, headline, subline, ctaLabel, url }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Staggered spring choreography: logo -> headline -> CTA -> URL
  const logoIn = spring({ fps, frame: frame - 0, config: { damping: 14, stiffness: 150 } });
  const headIn = spring({ fps, frame: frame - 7, config: { damping: 16, stiffness: 140 } });
  const ctaIn = spring({ fps, frame: frame - 14, config: { damping: 15, stiffness: 145 } });
  const urlIn = spring({ fps, frame: frame - 20, config: { damping: 18, stiffness: 130 } });

  // Subtle sheen sweep across Teal CTA button
  const sheenX = interpolate(frame, [20, 62], [-260, 760], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 34%, ${PALETTE.tealDark} 0%, ${PALETTE.navy} 52%, ${PALETTE.navyDeep} 100%)`,
        fontFamily: JAKARTA_FONT,
        color: PALETTE.white,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 200,
        paddingBottom: 310,
        paddingLeft: SAFE.left,
        paddingRight: SAFE.right,
        textAlign: 'center',
      }}
    >
      {/* Subtle teal ambient glow */}
      <div
        style={{
          position: 'absolute',
          width: 480,
          height: 480,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(20,184,166,0.28) 0%, transparent 70%)',
          top: 340,
          pointerEvents: 'none',
        }}
      />

      {/* 1. Official Logo Plaque */}
      <div
        style={{
          width: 220,
          height: 220,
          borderRadius: 40,
          backgroundColor: PALETTE.sand,
          border: `4px solid ${PALETTE.teal}`,
          boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16,
          marginBottom: 38,
          opacity: logoIn,
          transform: `scale(${0.78 + 0.22 * logoIn})`,
        }}
      >
        <Img src={logoSrc} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
      </div>

      {/* 2. Headline */}
      <div
        style={{
          width: 90,
          height: 6,
          borderRadius: 3,
          backgroundColor: PALETTE.amber,
          marginBottom: 24,
          opacity: headIn,
          transform: `scaleX(${headIn})`,
        }}
      />
      <div
        style={{
          fontFamily: FRAUNCES_FONT,
          fontSize: 58,
          fontWeight: 800,
          lineHeight: 1.08,
          letterSpacing: '-0.02em',
          marginBottom: 16,
          whiteSpace: 'pre-line',
          opacity: headIn,
          transform: `translateY(${(1 - headIn) * 28}px)`,
        }}
      >
        {headline}
      </div>
      <div
        style={{
          fontSize: 28,
          fontWeight: 600,
          color: 'rgba(250,247,242,0.88)',
          marginBottom: 46,
          opacity: headIn,
          transform: `translateY(${(1 - headIn) * 22}px)`,
        }}
      >
        {subline}
      </div>

      {/* 3. Glowing Teal CTA Button with sheen */}
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          padding: '26px 52px',
          borderRadius: 999,
          background: `linear-gradient(135deg, ${PALETTE.tealDark} 0%, ${PALETTE.teal} 100%)`,
          boxShadow: '0 16px 40px rgba(20,184,166,0.42), 0 0 0 3px rgba(255,255,255,0.22)',
          fontSize: 34,
          fontWeight: 800,
          color: PALETTE.white,
          marginBottom: 28,
          opacity: ctaIn,
          transform: `scale(${0.86 + 0.14 * ctaIn})`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            width: 110,
            background:
              'linear-gradient(105deg, transparent 0%, rgba(255,255,255,0.34) 50%, transparent 100%)',
            transform: `translateX(${sheenX}px)`,
            pointerEvents: 'none',
          }}
        />
        {ctaLabel}
      </div>

      {/* 4. URL */}
      <div
        style={{
          fontSize: 30,
          fontWeight: 700,
          letterSpacing: '0.01em',
          color: PALETTE.sand,
          opacity: urlIn,
          transform: `translateY(${(1 - urlIn) * 14}px)`,
        }}
      >
        {url}
      </div>
    </AbsoluteFill>
  );
};

export const PerezToursReelV3: React.FC<PerezToursReelV3Props> = ({
  logoSrc,
  locationTag,
  hookText,
  hookDurationSec = 1.8,
  hookPosition = 'top',
  hookTop = 294,
  hookFontSize = 68,
  allowCaptionsDuringHook,
  scenes,
  captions,
  chips,
  endCardDurationSec = 2.8,
  endCardHeadline,
  endCardSubline,
  endCardCtaLabel,
  endCardUrl,
  totalFrames,
  renderMode = 'reel',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const curSec = frame / fps;

  const endCardFrames = Math.round(endCardDurationSec * fps);
  const activeFrames = totalFrames - endCardFrames;
  const isEndCard = renderMode !== 'cover' && frame >= activeFrames;
  const progressPct = Math.min(100, (frame / Math.max(1, totalFrames - 1)) * 100);
  const progressBarOpacity =
    renderMode === 'cover'
      ? 1
      : interpolate(frame, [activeFrames - 8, activeFrames], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  // Editorial hook timing
  const showHook = renderMode === 'cover' || curSec < hookDurationSec;
  const hookSpring = spring({
    fps,
    frame,
    config: { damping: 14, stiffness: 150 },
  });
  const hookFadeOut =
    renderMode === 'cover'
      ? 1
      : interpolate(curSec, [hookDurationSec - 0.25, hookDurationSec], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  const canShowCaptionsWithHook = allowCaptionsDuringHook ?? hookPosition === 'top';
  const hideCaptionsForHook = showHook && !canShowCaptionsWithHook;

  // Active karaoke caption group (strictly 2-4 words, zero overlap with next group)
  const activeCaption =
    renderMode === 'cover' || isEndCard || hideCaptionsForHook
      ? null
      : captions.find((g, idx) => {
          const nextStart = idx + 1 < captions.length ? captions[idx + 1].startSec : Infinity;
          const maxEnd = Math.min(g.endSec + 0.12, nextStart);
          return curSec >= g.startSec && curSec < maxEnd;
        }) ?? null;

  // Active animated chip
  const activeChip =
    renderMode === 'cover' || isEndCard || hideCaptionsForHook
      ? null
      : chips.find((c) => curSec >= c.startSec && curSec <= c.endSec) ?? null;

  const transFrames = 8;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PALETTE.navyDeep,
        fontFamily: JAKARTA_FONT,
        overflow: 'hidden',
      }}
    >
      {/* Beat-aligned @remotion/transitions slideshow */}
      <Sequence durationInFrames={activeFrames}>
        <TransitionSeries>
          {scenes.map((scene, i) => {
            const isLast = i === scenes.length - 1;
            const pres = (
              scene.transition === 'slideUp'
                ? slide({ direction: 'from-bottom' })
                : scene.transition === 'wipeRight'
                  ? wipe({ direction: 'from-left' })
                  : scene.transition === 'wipeLeft'
                    ? wipe({ direction: 'from-right' })
                    : slide({ direction: 'from-right' })
            ) as unknown as TransitionPresentation<Record<string, unknown>>;

            return (
              <React.Fragment key={i}>
                <TransitionSeries.Sequence durationInFrames={scene.durationInFrames}>
                  <SceneVisual scene={scene} />
                </TransitionSeries.Sequence>
                {!isLast && (
                  <TransitionSeries.Transition
                    presentation={pres}
                    timing={linearTiming({ durationInFrames: transFrames })}
                  />
                )}
              </React.Fragment>
            );
          })}
        </TransitionSeries>
      </Sequence>

      {/* Safe-zone Caribbean Teal progress bar (y: 184..188, x: 140..940, fades out on END_CARD) */}
      {progressBarOpacity > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 184,
            left: SAFE.left,
            width: SAFE.overlayWidth,
            height: 4,
            borderRadius: 999,
            overflow: 'hidden',
            backgroundColor: 'rgba(255,255,255,0.24)',
            opacity: progressBarOpacity,
            zIndex: 40,
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${progressPct}%`,
              borderRadius: 999,
              backgroundColor: PALETTE.teal,
              boxShadow: `0 0 10px ${PALETTE.teal}`,
            }}
          />
        </div>
      )}

      {/* Top safe chrome: location pill + light #FAF7F2 logo plaque (y: 198..274, x: 140..940) */}
      {!isEndCard && (
        <div
          style={{
            position: 'absolute',
            top: SAFE.top,
            left: SAFE.left,
            width: SAFE.overlayWidth,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            zIndex: 30,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 20px',
              borderRadius: 999,
              backgroundColor: 'rgba(11,37,56,0.74)',
              backdropFilter: 'blur(8px)',
              border: '1.5px solid rgba(250,247,242,0.28)',
              fontSize: 21,
              fontWeight: 700,
              letterSpacing: '0.06em',
              color: PALETTE.sand,
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                backgroundColor: PALETTE.teal,
              }}
            />
            {locationTag}
          </div>

          <div
            style={{
              width: 76,
              height: 76,
              borderRadius: 18,
              backgroundColor: PALETTE.sand,
              border: `2px solid ${PALETTE.teal}`,
              boxShadow: '0 10px 24px rgba(0,0,0,0.34)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 6,
            }}
          >
            <Img src={logoSrc} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
        </div>
      )}

      {/* High-impact Editorial Hook (top canyon/sky band or bottom safe zone) */}
      {showHook && (
        <div
          style={{
            position: 'absolute',
            left: SAFE.overlayLeft,
            width: SAFE.overlayWidth,
            ...(hookPosition === 'top'
              ? { top: hookTop, textAlign: 'center' as const }
              : { bottom: SAFE.bottom, textAlign: 'left' as const }),
            zIndex: 28,
            opacity: hookFadeOut,
            transform: `translateY(${(1 - hookSpring) * (hookPosition === 'top' ? -20 : 30)}px) scale(${0.95 + 0.05 * hookSpring})`,
          }}
        >
          <div
            style={{
              fontFamily: FRAUNCES_FONT,
              fontSize: hookFontSize,
              fontWeight: 800,
              lineHeight: 1.06,
              color: PALETTE.white,
              letterSpacing: '-0.025em',
              whiteSpace: 'pre-line',
              textShadow:
                '0 8px 28px rgba(6,22,34,0.9), 0 2px 8px rgba(0,0,0,0.72), 0 0 2px rgba(6,22,34,0.85)',
            }}
          >
            {hookText}
          </div>
        </div>
      )}

      {/* Unified safe-zone stack: animated chip (~38px above) + karaoke captions (bottom: 390, width: 800 centered) */}
      {(activeChip || activeCaption) && (
        <div
          style={{
            position: 'absolute',
            left: SAFE.overlayLeft,
            width: SAFE.overlayWidth,
            bottom: SAFE.bottom,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 38,
            zIndex: 30,
          }}
        >
          {activeChip && (() => {
            const localF = Math.max(0, Math.round((curSec - activeChip.startSec) * fps));
            const chipIn = spring({ fps, frame: localF, config: { damping: 14, stiffness: 170 } });
            const chipOut = interpolate(
              curSec,
              [activeChip.endSec - 0.2, activeChip.endSec],
              [1, 0],
              { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
            );
            const bg = activeChip.accent === 'amber' ? PALETTE.amber : PALETTE.teal;
            const fg = activeChip.accent === 'amber' ? PALETTE.navyDeep : PALETTE.white;

            return (
              <div
                style={{
                  opacity: chipIn * chipOut,
                  transform: `scale(${0.82 + 0.18 * chipIn}) translateY(${(1 - chipIn) * 14}px)`,
                  maxWidth: SAFE.overlayWidth,
                }}
              >
                <div
                  style={{
                    padding: '12px 28px',
                    borderRadius: 999,
                    backgroundColor: bg,
                    color: fg,
                    fontSize: 26,
                    fontWeight: 800,
                    letterSpacing: '0.01em',
                    whiteSpace: 'nowrap',
                    boxShadow: '0 14px 32px rgba(6,22,34,0.48)',
                  }}
                >
                  {activeChip.text}
                </div>
              </div>
            );
          })()}

          {activeCaption && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px 22px',
                width: '100%',
              }}
            >
              {activeCaption.words.map((w, idx) => {
                const isActive = curSec >= w.startSec && curSec <= w.endSec + 0.06;
                const highlightColor = w.accent === 'teal' ? PALETTE.teal : PALETTE.amber;
                return (
                  <span
                    key={`${idx}-${w.text}`}
                    style={{
                      fontFamily: JAKARTA_FONT,
                      fontSize: 48,
                      fontWeight: 800,
                      lineHeight: 1.15,
                      color: isActive ? highlightColor : PALETTE.white,
                      transform: isActive ? 'scale(1.06)' : 'scale(1)',
                      display: 'inline-block',
                      textShadow:
                        '0 4px 18px rgba(6,22,34,0.95), 0 0 4px rgba(6,22,34,0.95), 2px 2px 0 rgba(6,22,34,0.85), -2px -2px 0 rgba(6,22,34,0.85)',
                    }}
                  >
                    {w.text}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Animated END_CARD (2.8s staggered spring) */}
      {isEndCard && (
        <Sequence from={activeFrames} durationInFrames={endCardFrames}>
          <EndCardV3
            logoSrc={logoSrc}
            headline={endCardHeadline}
            subline={endCardSubline}
            ctaLabel={endCardCtaLabel}
            url={endCardUrl}
          />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};
