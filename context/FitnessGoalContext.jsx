import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, onSnapshot, runTransaction, setDoc } from 'firebase/firestore';
import { getDb } from '../FireBase/firebase';
import { GOALS, isFitnessGoal } from '../utils/fitnessGoal';

const FitnessGoalContext = createContext(null);
const LEGACY_KEY = '@gymbro_fitness_goal';

export default function FitnessGoalProvider({ userId, children }) {
  const [goal, setGoal] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const storageKey = `${LEGACY_KEY}:${userId}`;

  useEffect(() => {
    let active = true;
    let unsubscribe;
    let migrating = false;
    const profileRef = doc(getDb(), 'users', userId);

    const subscribe = async () => {
      let saved = null;
      try {
        saved = await AsyncStorage.getItem(storageKey);
        if (!saved) {
          const legacy = await AsyncStorage.getItem(LEGACY_KEY);
          if (isFitnessGoal(legacy)) {
            await AsyncStorage.setItem(storageKey, legacy);
            await AsyncStorage.removeItem(LEGACY_KEY);
            saved = legacy;
          }
        }
      } catch (error) {
        console.warn('Unable to read cached fitness goal:', error);
      }

      if (!active) return;
      if (isFitnessGoal(saved)) {
        setGoal(saved);
        setLoaded(true);
      }

      unsubscribe = onSnapshot(profileRef, { includeMetadataChanges: true }, snapshot => {
        if (!active || snapshot.metadata.hasPendingWrites) return;
        const remoteGoal = snapshot.data()?.fitnessGoal;

        if (isFitnessGoal(remoteGoal)) {
          setGoal(remoteGoal);
          setLoaded(true);
          if (!snapshot.metadata.fromCache) {
            saved = remoteGoal;
            AsyncStorage.setItem(storageKey, remoteGoal).catch(error => {
              console.warn('Unable to cache fitness goal:', error);
            });
          }
          return;
        }

        // An empty offline snapshot cannot establish that the user has no goal.
        if (snapshot.metadata.fromCache) return;
        if (!isFitnessGoal(saved)) {
          setLoaded(true);
          return;
        }

        // Migrate existing local goals only if Firebase still has no saved goal.
        if (migrating) return;
        migrating = true;
        runTransaction(getDb(), async transaction => {
          const currentProfile = await transaction.get(profileRef);
          if (!isFitnessGoal(currentProfile.data()?.fitnessGoal)) {
            transaction.set(profileRef, { fitnessGoal: saved }, { merge: true });
          }
        }).catch(error => {
          console.warn('Unable to migrate fitness goal:', error);
        }).finally(() => {
          migrating = false;
        });
      }, error => {
        console.warn('Unable to sync fitness goal:', error);
      });
    };
    subscribe();
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [storageKey, userId]);

  const saveGoal = async nextGoal => {
    if (!isFitnessGoal(nextGoal)) throw new Error('Choose Bulk, Cut, or Maintain.');
    await setDoc(doc(getDb(), 'users', userId), { fitnessGoal: nextGoal }, { merge: true });
  };

  return <FitnessGoalContext.Provider value={{ goal, loaded, saveGoal, goals: GOALS }}>{children}</FitnessGoalContext.Provider>;
}

export const useFitnessGoal = () => {
  const context = useContext(FitnessGoalContext);
  if (!context) throw new Error('FitnessGoalProvider is required.');
  return context;
};
