import { dictionary } from './dictionary';
import { random, randomFrom } from './dice';
import { an, capitalize, identity } from './helpers';

export const vowels = ['a', 'e', 'i', 'o', 'u'];

const getNoun = () => randomFrom(dictionary.nouns);
const getVerb = () => randomFrom(dictionary.verbs);
const getAdjective = () => randomFrom(dictionary.adjectives);
const getAdverb = () => randomFrom(dictionary.adverbs);

const getSubject = () => capitalize(`${getAdjective()} ${getNoun()}`);
const getAction = () => capitalize(`${getVerb()} ${getAdverb()}`);

const getGoal = () => {
  const adverb = Math.random() > 0.7 ? getAdverb() : '';
  const verb = getVerb();
  const adjective = Math.random() > 0.3 ? getAdjective() : '';
  const noun = getNoun();
  const a = an(adjective || noun);

  return ['To', adverb, verb, a, adjective, noun].filter(identity).join(' ');
};

const getName1 = () => {
  let result = '';

  let i, j;
  const syllables = randomFrom([1, 2, 2, 2, 2, 2, 2, 3, 3, 4]);
  for (let syllable = 0; syllable < syllables; syllable++) {
    i = Math.floor(Math.random() * dictionary.names1.length);
    const nameRow = dictionary.names1[i];
    if (nameRow !== undefined) {
      j = Math.floor(Math.random() * nameRow.length);
      const nameChar = nameRow[j];
      if (nameChar !== undefined) {
        result += nameChar;
      }
    }
  }

  return capitalize(result);
};

const getName2 = () => {
  let result = '';

  let i, j;
  const syllables = randomFrom([1, 2, 2, 2, 2, 2, 2, 3, 3, 4]);
  for (let syllable = 0; syllable < syllables; syllable++) {
    i = Math.floor(Math.random() * dictionary.names2.length);
    const nameRow = dictionary.names2[i];
    if (nameRow !== undefined) {
      j = Math.floor(Math.random() * nameRow.length);
      const nameChar = nameRow[j];
      if (nameChar !== undefined) {
        result += nameChar;
      }
    }
  }

  return capitalize(result);
};

const getName3 = () => {
  let result = '';

  let i = 0;
  let toAdd: [string, number] | undefined;
  let type: 'vowel' | 'consonant' = 'vowel';
  const syllables = randomFrom([1, 2, 3, 3, 4, 4, 4, 4, 5, 5, 6, 6, 7, 7, 8, 9]);
  for (let syllable = 0; syllable < syllables; syllable++) {
    try {
      do {
        i = Math.floor(Math.random() * dictionary.names3[type].length);
        toAdd = dictionary.names3[type][i];
        if (toAdd === undefined) break;
        // Check if valid syllable location
        if (syllable === 0) {
          // first syllable
          if (toAdd[1] & 2) break;
        } else if (syllable === syllables - 1) {
          // last syllable
          if (toAdd[1] & 1) break;
        } else {
          // middle syllable
          if (toAdd[1] & 4) break;
        }
      } while (true);
      if (toAdd !== undefined) {
        result += toAdd[0];
      }
    } catch (err) {
      console.error(err);
    }
    type = type === 'vowel' ? 'consonant' : 'vowel';
  }

  return capitalize(result);
};

const getName4 = () => {
  const firstName = dictionary.names4[0];
  const lastName = dictionary.names4[1];
  if (firstName === undefined || lastName === undefined) {
    throw new Error('Name dictionary not properly initialized');
  }
  return randomFrom(firstName) + ' ' + randomFrom(lastName);
};

const getNames = [getName1, getName2, getName3, getName4, getName4, getName4];
const getSomeName = () => {
  const id = random(0, 5);
  const callback = getNames[id];
  if (callback === undefined) {
    throw new Error('Invalid name generator index');
  }
  if (id <= 2) {
    if (Math.random() > 0.9) {
      return `${callback()} ${callback()} ${callback()}`;
    } else {
      return `${callback()} ${callback()}`;
    }
  } else {
    return callback();
  }
};

const getJob = () => capitalize(randomFrom(dictionary.occupations));

const getAspects = () => {
  const word1 = randomFrom(dictionary.descriptors);
  const word2 = randomFrom(dictionary.descriptors, word1);

  return capitalize(`${word1} and ${word2}`);
};

const getSkills = () => {
  const good = randomFrom(dictionary.skills);
  const bad = randomFrom(dictionary.skills, good);

  const [goodSkill, goodType] = good;
  const [badSkill, badType] = bad;

  let goodStr = `good ${goodSkill}`;
  if (goodType === 0) goodStr = `good ${goodSkill} skills`;
  if (goodType === 1) goodStr = `good at ${goodSkill}`;
  if (goodType === 2) goodStr = `good with ${goodSkill}`;
  let badStr = `bad ${badSkill}`;
  if (badType === 0) badStr = `bad ${badSkill} skills`;
  if (badType === 1) badStr = `bad at ${badSkill}`;
  if (badType === 2) badStr = `bad with ${badSkill}`;

  return capitalize(`${goodStr} but ${badStr}`);
};

const getTownName = () => {
  const prefix = dictionary.settlements[0];
  const suffix = dictionary.settlements[1];
  if (prefix === undefined || suffix === undefined) {
    throw new Error('Settlement dictionary not properly initialized');
  }
  return capitalize(randomFrom(prefix) + randomFrom(suffix));
};

const getBuilding = () => capitalize(`${randomFrom(dictionary.adjectives)} ${randomFrom(dictionary.buildings)}`);

const getWilderness = () => capitalize(`${randomFrom(dictionary.adjectives)} ${randomFrom(dictionary.locations)}`);

const getLocationDescription = () => {
  const word1 = randomFrom(dictionary.adjectives);
  const word2 = randomFrom(dictionary.adjectives, word1);

  return capitalize(`${word1} and ${word2}`);
};

export const generateWord = (type: string): string => {
  switch (type) {
    case 'promptSubject':
      return getSubject();
    case 'promptAction':
      return getAction();
    case 'promptGoal':
      return getGoal();

    case 'npcName':
      return getSomeName();
    case 'npcAspects':
      return getAspects();
    case 'npcSkills':
      return getSkills();
    case 'npcJob':
      return getJob();

    case 'locName':
      return getTownName();
    case 'locBuilding':
      return getBuilding();
    case 'locWilderness':
      return getWilderness();
    case 'locDescription':
      return getLocationDescription();

    default:
      return '';
  }
};

export const getDefaultDictionary = (type: string): string[] | undefined => {
  switch (type) {
    case 'noun':
      return dictionary.nouns;
    case 'verb':
      return dictionary.verbs;
    case 'adjective':
      return dictionary.adjectives;
    case 'adverb':
      return dictionary.adverbs;
    case 'job':
      return dictionary.occupations;
    case 'occupation':
      return dictionary.occupations;
    case 'aspect':
      return dictionary.descriptors;
    case 'descriptor':
      return dictionary.descriptors;
    case 'town name':
      return [getTownName(), getTownName(), getTownName(), getTownName()];
    case 'in wild':
      return dictionary.locations;
    case 'in town':
      return dictionary.buildings;
    default:
      return undefined;
  }
};
