const PLATFORM_CONFIG: Record<string, { icon: string; label: string }> = {
  TIKTOK: { icon: 'music_note', label: 'TikTok' },
  INSTAGRAM: { icon: 'photo_camera', label: 'Instagram' },
  FACEBOOK: { icon: 'menu_book', label: 'Facebook' },
};

export function PlatformIcon({ platform, className = 'text-[18px]' }: { platform: string; className?: string }) {
  const config = PLATFORM_CONFIG[platform] || { icon: 'share', label: platform };
  return <span className={`material-symbols-outlined ${className}`}>{config.icon}</span>;
}

export function platformLabel(platform: string): string {
  return PLATFORM_CONFIG[platform]?.label || platform;
}
