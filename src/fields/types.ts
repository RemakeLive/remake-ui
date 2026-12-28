import type { Component } from 'vue';

export type ControlSize = 'sm' | 'md';
export interface SelectOption<T> {
  value: T;
  label: string;
  disabled?: boolean;
  icon?: Component;
  color?: string;
}

export interface AccountFormLabels {
  title: string;
  email: string;
  password: string;
  showPassword: string;
  hidePassword: string;
  signIn: string;
  signingIn: string;
  register: string;
  registering: string;
  newAccount: string;
  hasAccount: string;
  passwordRule: string;
}
