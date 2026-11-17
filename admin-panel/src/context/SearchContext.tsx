import { createContext, useContext } from 'react';

export interface SearchContextValue {
  searchQuery: string;
  setSearchQuery: (value: string) => void;
}

export const SearchContext = createContext<SearchContextValue | null>(null);

export function useSearch(): SearchContextValue {
  const ctx = useContext(SearchContext);
  if (!ctx) {
    return {
      searchQuery: '',
      setSearchQuery: () => {},
    };
  }
  return ctx;
}
