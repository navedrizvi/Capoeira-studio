import au from './au.js';
import auDeUmaMao from './au_de_uma_mao.js';
import auSemMao from './au_sem_mao.js';
import bencao from './bencao.js';
import beijaFlor from './beija_flor.js';
import chapa from './chapa.js';
import cocorinha from './cocorinha.js';
import esquivaDeLado from './esquiva_de_lado.js';
import ginga from './ginga.js';
import gingaCocorinha from './ginga_cocorinha.js';
import { marteloBackBack, marteloBackSideways, marteloFrontBack, marteloFrontSideways } from './martelo.js';
import meiaLuaDeFrente from './meia_lua_de_frente.js';
import queixada from './queixada.js';
import stepFienta from './step_fienta.js';
import stepFientaStepForward from './step_fienta_step_forward.js';
import type { MovementDefinition } from '../types.js';

export const movementDefinitions: MovementDefinition[] = [
  au,
  auDeUmaMao,
  auSemMao,
  beijaFlor,
  ginga,
  gingaCocorinha,
  cocorinha,
  meiaLuaDeFrente,
  bencao,
  queixada,
  esquivaDeLado,
  stepFienta,
  stepFientaStepForward,
  marteloFrontSideways,
  marteloFrontBack,
  marteloBackSideways,
  marteloBackBack,
  chapa,
];

export const movementRecipes = movementDefinitions.filter((definition) => definition.type === 'movement');
