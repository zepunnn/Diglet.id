export interface SocialLinkItem {
  id: 'github' | 'instagram' | 'x';
  label: string;
  handle?: string;
  url: string;
}

const env = import.meta.env;

export const CREATOR_CONFIG = {
  appName: 'diglet.id',
  creatorName: env.VITE_CREATOR_NAME || 'Fakhri Muhammad Al Hisyam',
  supportEmail: env.VITE_SUPPORT_EMAIL || 'fakhrimuhammadalhisyam@gmail.com',
  socials: [
    {
      id: 'github',
      label: 'GitHub',
      handle: env.VITE_CREATOR_GITHUB_HANDLE || '',
      url: env.VITE_CREATOR_GITHUB_URL || 'https://github.com/zepunnn',
    },
    {
      id: 'instagram',
      label: 'Instagram',
      handle: env.VITE_CREATOR_IG_HANDLE || '',
      url: env.VITE_CREATOR_IG_URL || 'https://www.instagram.com/fakhrimah_/',
    },
    {
      id: 'x',
      label: 'X',
      handle: env.VITE_CREATOR_X_HANDLE || '',
      url: env.VITE_CREATOR_X_URL || 'https://x.com/ZepunChan',
    },
  ] satisfies SocialLinkItem[],
};