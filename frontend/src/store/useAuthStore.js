/**
 * Authentication Store (Zustand)
 * Manages user authentication state
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import authApi from '../api/authApi.js';
import useSocketStore from './useSocketStore.js';
import usePresenceStore from './usePresenceStore.js';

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
          const { user, token, socketToken } = response || {};
          
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
          });

          // Store tokens in sessionStorage to isolate per-tab sessions
          sessionStorage.setItem('token', token);
          if (socketToken) sessionStorage.setItem('socketToken', socketToken);

          // Proactively connect socket to reflect ONLINE presence immediately
          try {
            const connect = useSocketStore.getState().connect;
            if (typeof connect === 'function') connect(token);
          } catch (_) {}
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
          const { user, token, socketToken } = response || {};
          
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
          });

          sessionStorage.setItem('token', token);
          if (socketToken) sessionStorage.setItem('socketToken', socketToken);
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
      logout: async () => {
        // Inform backend to set OFFLINE as a safety net
        try {
          await authApi.logout();
        } catch (_) {}
        try {
          const disconnect = useSocketStore.getState().disconnect;
          if (typeof disconnect === 'function') disconnect();
        } catch (_) {}

        try {
          const clearPresence = usePresenceStore.getState().clear;
          if (typeof clearPresence === 'function') clearPresence();
        } catch (_) {}

        sessionStorage.removeItem('token');
        sessionStorage.removeItem('socketToken');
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
      // Use sessionStorage to avoid cross-tab user collisions
      storage: createJSONStorage(() => sessionStorage),
      // Do not persist token/isAuthenticated to prevent one tab overriding another
      partialize: (state) => ({
        user: state.user,
      }),
    }
  )
);

export default useAuthStore;

