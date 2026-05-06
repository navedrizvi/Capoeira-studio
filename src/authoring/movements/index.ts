import au from './au.js';
import auDeUmaMao from './au_de_uma_mao.js';
import auSemMao from './au_sem_mao.js';
import bencao from './bencao.js';
import cocorinha from './cocorinha.js';
import esquivaDeLado from './esquiva_de_lado.js';
import ginga from './ginga.js';
import gingaCocorinha from './ginga_cocorinha.js';
import meiaLuaDeFrente from './meia_lua_de_frente.js';
import queixada from './queixada.js';
import queixadaLeft from './queixada_left.js';
import stepFienta from './step_fienta.js';
import stepFientaStepForward from './step_fienta_step_forward.js';
import type { MovementDefinition } from '../types.js';

export const movementDefinitions: MovementDefinition[] = [
  au,
  auDeUmaMao,
  auSemMao,
  ginga,
  gingaCocorinha,
  cocorinha,
  meiaLuaDeFrente,
  bencao,
  queixada,
  queixadaLeft,
  esquivaDeLado,
  stepFienta,
  stepFientaStepForward,
];

export const movementRecipes = movementDefinitions.filter((definition) => definition.type === 'movement');
