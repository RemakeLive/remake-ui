import type { InjectionKey } from 'vue';
import type { JsonObject, OpenMediaPicker } from '../../types';
import type { SchemaOption } from '../schema-form/lib/schema-fields';

export interface RendererOptions {
  disabled?: boolean;
  busyActions?: readonly string[];
  options?: Readonly<Record<string, readonly SchemaOption[]>>;
  openMediaPicker?: OpenMediaPicker;
}

interface RendererContext {
  settings: RendererOptions;
  readonly values: JsonObject;
  readonly invalid: boolean;
  update: (values: JsonObject) => void;
  action: (name: string) => void;
  setInvalid: (id: string, invalid: boolean) => void;
}

export const rendererKey: InjectionKey<RendererContext> = Symbol('schema-renderer');
