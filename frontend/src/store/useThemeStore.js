/**
 * Theme Store (Zustand)
 * Manages dark/light mode
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

const useThemeStore = create(
  persist(
    (set) => ({
      // State
      theme: 'light', // 'light' or 'dark'

      // Actions
      /**
       * Toggle theme
       */
      toggleTheme: () => {
        set((state) => ({
          theme: state.theme === 'light' ? 'dark' : 'light',
        }));
        updateDocumentClass();
      },

      /**
       * Set theme
       */
      setTheme: (theme) => {
        set({ theme });
        updateDocumentClass();
      },
    }),
    {
      name: 'theme-storage',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state) {
          updateDocumentClass(state.theme);
        }
      },
    }
  )
);

/**
 * Update document class for theme
 */
const updateDocumentClass = (theme) => {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
};

export default useThemeStore;

