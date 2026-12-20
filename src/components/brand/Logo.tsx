import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

export const OFFICIAL_LOGO_SRC = '/assets/aistudio/Logo_a55a2647.png';
export const OFFICIAL_LOGO_WIDTH = 1536;
export const OFFICIAL_LOGO_HEIGHT = 1024;

interface OfficialLogoImageProps {
  alt?: string;
  className?: string;
  priority?: boolean;
  animateEntrance?: boolean;
}

/**
 * Renders the authentic Choco by Ammu official logo artwork without altering
 * proportions, colours, or lettering. Reserves intrinsic 3:2 dimensions to
 * prevent layout shift and blends naturally into the Noir Cocoa surfaces.
 */
export const OfficialLogoImage: React.FC<OfficialLogoImageProps> = ({
  alt = 'Choco by Ammu official logo',
  className = 'h-11 w-auto',
  priority = false,
  animateEntrance = false,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const baseClass = `aspect-[3/2] object-contain rounded-lg select-none shrink-0 ${className}`;

  if (animateEntrance && !prefersReducedMotion) {
    return (
      <motion.img
        src={OFFICIAL_LOGO_SRC}
        alt={alt}
        width={OFFICIAL_LOGO_WIDTH}
        height={OFFICIAL_LOGO_HEIGHT}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        draggable={false}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        className={baseClass}
      />
    );
  }

  return (
    <img
      src={OFFICIAL_LOGO_SRC}
      alt={alt}
      width={OFFICIAL_LOGO_WIDTH}
      height={OFFICIAL_LOGO_HEIGHT}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      draggable={false}
      className={baseClass}
    />
  );
};

interface LogoProps {
  variant?: 'wordmark' | 'seal' | 'compact' | 'badge';
  brandName?: string;
  theme?: 'light' | 'dark' | 'cream';
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
}

export const BrandLogo: React.FC<LogoProps> = ({
  variant = 'wordmark',
  brandName = 'Choco by Ammu',
  theme = 'dark',
  className = '',
  size = 'md',
  showTagline = false,
}) => {
  const isDark = theme === 'dark';
  const primaryColor = isDark ? '#F5ECE2' : '#1E120C';
  const secondaryColor = isDark ? '#D4AF7A' : '#885137';

  if (variant === 'compact') {
    return (
      <div className={`inline-flex items-center gap-3 ${className}`}>
        <OfficialLogoImage
          alt={`${brandName} logo`}
          className="h-10 sm:h-11 w-auto"
          animateEntrance={false}
        />
        <span
          className="text-xl sm:text-[22px] font-semibold tracking-tight font-serif-luxury whitespace-nowrap leading-none"
          style={{ color: primaryColor }}
        >
          {brandName}
        </span>
      </div>
    );
  }

  if (variant === 'seal' || variant === 'badge') {
    const sealSizes = {
      sm: 'h-16',
      md: 'h-24',
      lg: 'h-32 sm:h-36',
      xl: 'h-40 sm:h-44',
    };

    return (
      <div className={`inline-flex flex-col items-center select-none ${className}`}>
        <OfficialLogoImage
          alt={`${brandName} official emblem`}
          className={`${sealSizes[size]} w-auto rounded-xl`}
          animateEntrance
        />
        {showTagline && (
          <span
            className="mt-3 text-[10px] uppercase tracking-[0.22em] font-medium"
            style={{ color: secondaryColor }}
          >
            A Little Luxury in Every Bite
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      <OfficialLogoImage
        alt={brandName}
        className="h-24 sm:h-28 w-auto rounded-xl"
        animateEntrance
      />
      {showTagline && (
        <span
          className="mt-3 text-[10px] uppercase tracking-[0.24em] font-medium"
          style={{ color: secondaryColor }}
        >
          A Little Luxury in Every Bite
        </span>
      )}
    </div>
  );
};
