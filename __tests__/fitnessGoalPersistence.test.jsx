import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onSnapshot, runTransaction, setDoc } from 'firebase/firestore';
import FitnessGoalProvider, { useFitnessGoal } from '../context/FitnessGoalContext';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

jest.mock('../FireBase/firebase', () => ({ getDb: () => 'db' }));
jest.mock('firebase/firestore', () => ({
  doc: jest.fn((db, ...path) => path.join('/')),
  onSnapshot: jest.fn(),
  runTransaction: jest.fn(),
  setDoc: jest.fn(),
}));

const profile = 'users/test-user';
const cacheKey = '@gymbro_fitness_goal:test-user';
let renderer;
let value;
let receiveSnapshot;
let unsubscribe;

const snapshot = (goal, metadata = {}) => ({
  data: () => goal ? { fitnessGoal: goal } : undefined,
  metadata: { fromCache: false, hasPendingWrites: false, ...metadata },
});

function Consumer() {
  value = useFitnessGoal();
  return null;
}

async function mount() {
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <FitnessGoalProvider userId="test-user"><Consumer /></FitnessGoalProvider>,
    );
  });
}

beforeEach(() => {
  jest.resetAllMocks();
  AsyncStorage.getItem.mockResolvedValue(null);
  AsyncStorage.setItem.mockResolvedValue(undefined);
  AsyncStorage.removeItem.mockResolvedValue(undefined);
  setDoc.mockResolvedValue(undefined);
  unsubscribe = jest.fn();
  onSnapshot.mockImplementation((ref, options, callback) => {
    receiveSnapshot = callback;
    return unsubscribe;
  });
  // resetAllMocks also resets the mocked document-reference implementation.
  require('firebase/firestore').doc.mockImplementation((db, ...path) => path.join('/'));
});

afterEach(async () => {
  await act(async () => renderer?.unmount());
});

test('waits for a server-confirmed missing goal before prompting', async () => {
  await mount();
  await act(async () => receiveSnapshot(snapshot(null, { fromCache: true })));
  expect(value.loaded).toBe(false);
  await act(async () => receiveSnapshot(snapshot(null)));
  expect(value.loaded).toBe(true);
  expect(value.goal).toBeNull();
});

test('loads the account goal on a new device and follows manual changes', async () => {
  await mount();
  await act(async () => receiveSnapshot(snapshot('cut')));
  expect(value.goal).toBe('cut');
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(cacheKey, 'cut');
  await act(async () => value.saveGoal('bulk'));
  expect(setDoc).toHaveBeenCalledWith(profile, { fitnessGoal: 'bulk' }, { merge: true });
  await act(async () => receiveSnapshot(snapshot('bulk', { hasPendingWrites: true })));
  expect(value.goal).toBe('cut');
  await act(async () => receiveSnapshot(snapshot('bulk')));
  expect(value.goal).toBe('bulk');
});

test('uses a cached goal offline and prefers the saved cloud goal', async () => {
  AsyncStorage.getItem.mockResolvedValueOnce('maintain');
  await mount();
  expect(value.goal).toBe('maintain');
  await act(async () => receiveSnapshot(snapshot(null, { fromCache: true })));
  expect(value.goal).toBe('maintain');
  await act(async () => receiveSnapshot(snapshot('cut')));
  expect(value.goal).toBe('cut');
  expect(runTransaction).not.toHaveBeenCalled();
});

test('migrates a local goal when the account has none and preserves concurrent cloud changes', async () => {
  AsyncStorage.getItem.mockResolvedValueOnce('bulk');
  const transaction = { get: jest.fn().mockResolvedValue(snapshot(null)), set: jest.fn() };
  runTransaction.mockImplementation((db, callback) => callback(transaction));
  await mount();
  await act(async () => receiveSnapshot(snapshot(null)));
  expect(transaction.set).toHaveBeenCalledWith(profile, { fitnessGoal: 'bulk' }, { merge: true });
  transaction.set.mockClear();
  transaction.get.mockResolvedValue(snapshot('cut'));
  await act(async () => receiveSnapshot(snapshot(null)));
  expect(transaction.set).not.toHaveBeenCalled();
  await act(async () => receiveSnapshot(snapshot('cut')));
  expect(value.goal).toBe('cut');
});
