import { GLSL3, ShaderMaterial, type ShaderMaterialParameters } from 'three';
import gold from '../shaders/gold.glsl?raw';
import lens from '../shaders/lens.glsl?raw';
import { linear } from './palette';

const chunks: Record<string, string> = { lens, gold };
const include = (source: string) => source.replace(/#include <(\w+)>/g, (line, name) => chunks[name] ?? line);

/** Palette colours, ready to spread into a material's uniforms. */
export const colours = {
  cMidnight: { value: linear('midnight') },
  cRoyal: { value: linear('royal') },
  cViolet: { value: linear('violet') },
  cUltra: { value: linear('ultraviolet') },
  cOrchid: { value: linear('orchid') },
  cGold: { value: linear('gold') },
  cChampagne: { value: linear('champagne') },
  cIvory: { value: linear('ivory') },
};

/** ShaderMaterial in GLSL ES 3.00 that understands `#include <lens>` and `#include <gold>`. */
export function glsl(parameters: ShaderMaterialParameters) {
  return new ShaderMaterial({
    ...parameters,
    glslVersion: GLSL3,
    vertexShader: include(parameters.vertexShader ?? ''),
    fragmentShader: include(parameters.fragmentShader ?? ''),
  });
}
