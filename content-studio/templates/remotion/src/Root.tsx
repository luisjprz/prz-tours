import React from 'react';
import { Composition } from 'remotion';
import { PerezToursReel916, type PerezToursReelProps } from './PerezToursReel916';

const FPS = 30;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="PerezToursReel916"
      component={PerezToursReel916 as unknown as React.FC<Record<string, unknown>>}
      durationInFrames={15 * FPS}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={{
        badgeText: 'PEREZ TOURS & TRANSFERS · PUERTO PLATA',
        overlayText1: 'Private Puerto Plata excursions with Carlos Perez',
        overlayText2: 'Pickup at the main front gate of Amber Cove and Taino Bay',
        overlayText3: 'Certified park guides lead every waterfall jump',
        overlayCta: 'Book your private excursion online',
        endCardTitle: 'Explore Puerto Plata With Carlos Perez',
        endCardBookingUrl: 'perez-tours.com/en/book',
        endCardWhatsapp: '+1 (809) 481 2250',
        durationSec: 15,
        endCardDurationSec: 3,
        renderMode: 'reel',
      } satisfies PerezToursReelProps}
      calculateMetadata={({ props }) => {
        const typed = props as PerezToursReelProps;
        const sec =
          typeof typed.durationSec === 'number' && typed.durationSec > 0
            ? typed.durationSec
            : 15;
        return {
          durationInFrames: Math.max(30, Math.round(sec * FPS)),
          fps: FPS,
          width: 1080,
          height: 1920,
        };
      }}
    />
  );
};
