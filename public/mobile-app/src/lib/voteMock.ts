import { userStore } from '$lib/state/User.svelte.js';

export type VoteData = {
  voterLabel: string;
  nationalNumber: string;
  pollingStationNumber: string;
  pollingStationName: string;
  pollingStationAddress: string;
  pollingStationOrder: string;
};

const fcUsers = new Map<string, string>();
fcUsers.set('01d6f14bd06de19c43c2984da5fb1a6941ac7d964f2a7c191d696e4a76aaf986', 'test');
fcUsers.set(
  '9862d9413e700458e0f00fca95e5533a0077d0d3df6699c9abde12232ff361b3',
  'test_GERALDINE'
);
fcUsers.set(
  '390583e1a142c991d44168a93f9f7d509edcbf6690e5fa7ec933d6ff74ea87dc',
  'test_ELSA'
);
fcUsers.set(
  '9a5b50614aedfd58186ae51fb9a997af690195a1e6e39394bbc46144aef48d45',
  'test_DAVID'
);
fcUsers.set(
  'e2ebae8462b3ccc73285f5620780e5f066eeb31b986a270f1937a424aeceeb24',
  'test_FABIEN'
);
fcUsers.set(
  'bf4ac6e01032ae73aaa26a10a541d9e6b5514340ac0234b5c99ed7902b369853',
  'test_NICOLAS'
);

const mockedData: Record<string, Omit<VoteData, 'voterLabel'>> = {
  test: {
    nationalNumber: '1292992124',
    pollingStationNumber: '19',
    pollingStationName: 'Collège Lakanal',
    pollingStationAddress: '17 Rue Lakanal, 92700 Colombes',
    pollingStationOrder: '435',
  },
  test_GERALDINE: {
    nationalNumber: '1292992124',
    pollingStationNumber: '11',
    pollingStationName: 'Collège Lakanal',
    pollingStationAddress: '17 Rue Pasteur, 92700 Colombes',
    pollingStationOrder: '435',
  },
  test_ELSA: {
    nationalNumber: '1292992124',
    pollingStationNumber: '7',
    pollingStationName: 'Collège Lakanal',
    pollingStationAddress: '17 Rue Victor Hugo, 92700 Colombes',
    pollingStationOrder: '76',
  },
  test_DAVID: {
    nationalNumber: '1292992124',
    pollingStationNumber: '5',
    pollingStationName: 'Collège Lakanal',
    pollingStationAddress: '17 Rue Lamartine, 92700 Colombes',
    pollingStationOrder: '35',
  },
  test_FABIEN: {
    nationalNumber: '1292992124',
    pollingStationNumber: '18',
    pollingStationName: 'Collège Lakanal',
    pollingStationAddress: '17 Rue Flaubert, 92700 Colombes',
    pollingStationOrder: '654',
  },
  test_NICOLAS: {
    nationalNumber: '1292992124',
    pollingStationNumber: '2',
    pollingStationName: 'Collège Lakanal',
    pollingStationAddress: '17 Rue Ionesco, 92700 Colombes',
    pollingStationOrder: '123',
  },
};

const getVoterLabel = (): string => {
  if (userStore.connected?.identity?.gender === 'female') {
    return 'électrice';
  }
  return 'électeur';
};

export const buildVoteData = (): VoteData => {
  const fcHash: string = localStorage.getItem('user_fc_hash') || '';
  const userLogin = fcHash ? fcUsers.get(fcHash) : undefined;

  if (userLogin && mockedData[userLogin]) {
    return {
      voterLabel: getVoterLabel(),
      ...mockedData[userLogin],
    } as VoteData;
  }

  return {
    voterLabel: getVoterLabel(),
    nationalNumber: '',
    pollingStationNumber: '',
    pollingStationName: '',
    pollingStationAddress: '',
    pollingStationOrder: '',
  } as VoteData;
};
