/**
 * Authentication Store (Zustand)
 * Manages user authentication state
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import authApi from '../api/authApi.js';

const useAuthStore = create(
  persist(
    (set, get) => ({
      // State
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      // Actions
      /**
       * Login user
       */
      login: async (credentials) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authApi.login(credentials);
          const { user, token } = response.data;
          
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
          });

          // Store token in localStorage for axios
          localStorage.setItem('token', token);
          return { success: true, user };
        } catch (error) {
          const errorMessage = error.response?.data?.message || error.message;
          set({ error: errorMessage, isLoading: false });
          throw error;
        }
      },

      /**
       * Register user
       */
      register: async (data) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authApi.register(data);
          const { user, token } = response.data;
          
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
          });

          localStorage.setItem('token', token);
          return { success: true, user };
        } catch (error) {
          const errorMessage = error.response?.data?.message || error.message;
          set({ error: errorMessage, isLoading: false });
          throw error;
        }
      },

      /**
       * Logout user
       */
      logout: () => {
        localStorage.removeItem('token');
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          error: null,
        });
      },

      /**
       * Update user profile
       */
      updateProfile: async (updates) => {
        set({ isLoading: true });
        try {
          const response = await authApi.updateProfile(updates);
          const updatedUser = response.data;
          
          set({
            user: { ...get().user, ...updatedUser },
            isLoading: false,
          });
          
          return updatedUser;
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      /**
       * Get current user
       */
      getMe: async () => {
        set({ isLoading: true });
        try {
          const response = await authApi.getMe();
          const user = response.data;
          
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
          });
          
          return user;
        } catch (error) {
          set({ isAuthenticated: false, isLoading: false });
          throw error;
        }
      },

      /**
       * Clear error
       */
      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

export default useAuthStore;

