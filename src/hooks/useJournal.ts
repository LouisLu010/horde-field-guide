import { useEffect, useState } from 'react';
import {
  emptyJournal,
  JOURNAL_KEY,
  parseJournal,
  readJournal,
  writeJournal,
} from '../lib/quest-utils.ts';

function getInitialJournal() {
  try {
    return readJournal(window.localStorage);
  } catch {
    return { journal: emptyJournal(), available: false };
  }
}

export function useJournal() {
  const [initial] = useState(getInitialJournal);
  const [journal, setJournal] = useState(initial.journal);
  const [saved, setSaved] = useState(initial.available);

  useEffect(() => {
    try {
      setSaved(writeJournal(window.localStorage, journal));
    } catch {
      setSaved(false);
    }
  }, [journal]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === JOURNAL_KEY) setJournal(parseJournal(event.newValue));
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  return { journal, setJournal, saved };
}
