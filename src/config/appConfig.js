/**
 * Public UI configuration for Our Little World 💗
 * IMPORTANT: Never store PINs, passwords, or secret keys in this file or VITE_* vars.
 * The shared PIN is verified strictly on the server via process.env.SHARED_PIN.
 */
export const APP_CONFIG = {
  LOGIN_SUBTITLE: 'Someone has created a little world just for you.',
  LOGIN_PHOTO_LINE:
    "You didn't know it, but your presence became one of my favourite parts of life.",

  // Provided login photo (copied untouched from D:\PROJECT WORK\our_little_world\photo4.jpeg)
  LOGIN_PHOTO: '/images/photo4.jpeg',
  LOGIN_PHOTO_ALT: 'Jaanu Akka and Thambi Dilli',

  // Custom song file (already present at public/music/our-song.mp3)
  SONG_SRC: '/music/our-song.mp3',
  SONG_TITLE: 'Our Little Song 💗',
  SONG_SUBTITLE: 'Some memories are better felt with music.',
};
