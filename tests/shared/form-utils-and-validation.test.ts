import { describe, expect, it } from 'vite-plus/test';
import { z } from 'zod';
import {
  getFieldError,
  hasFieldError,
  zodFieldValidator,
  zodValidator,
} from '../../src/shared/infrastructure/lib/form-utils';
import {
  formatApiErrors,
  getErrorMessages,
  parse,
  safeParse,
  validate,
} from '../../src/shared/validation';
import { SignInSchema } from '../../src/shared/types/auth';

const t = ((key: string) => `t:${key}`) as never;

describe('form utils', () => {
  it('extracts and translates field errors from several shapes', () => {
    expect(getFieldError([], t)).toBeNull();
    expect(getFieldError(['validation.email.invalid'], t)).toBe('t:validation.email.invalid');

    const zodError = new z.ZodError([
      { code: 'custom', path: ['email'], message: 'validation.email.invalid' },
    ]);
    expect(getFieldError([zodError], t)).toBe('t:validation.email.invalid');
    expect(getFieldError([{ message: 'validation.password.minLength' }], t)).toBe(
      't:validation.password.minLength',
    );
    expect(getFieldError([{ issues: [{ message: 'validation.name.minLength' }] }], t)).toBe(
      't:validation.name.minLength',
    );
    expect(getFieldError([{ issues: [{}] }], t)).toBeNull();
    expect(getFieldError([{}], t)).toBeNull();
    expect(getFieldError([42], t)).toBe('t:42');
  });

  it('shows field errors only after blur', () => {
    expect(hasFieldError(false, ['x'])).toBe(false);
    expect(hasFieldError(true, [])).toBe(false);
    expect(hasFieldError(true, ['x'])).toBe(true);
  });

  it('maps Zod object and field validators', () => {
    const objectValidator = zodValidator(
      z.object({
        email: z.string().min(1, 'validation.email.invalid'),
      }),
    );
    expect(objectValidator({ value: { email: 'ada@example.com' } })).toBeUndefined();
    expect(objectValidator({ value: { email: '' } })).toEqual({
      email: 'validation.email.invalid',
    });

    const rootValidator = zodValidator(z.string().min(2, 'validation.name.minLength'));
    expect(rootValidator({ value: 'A' })).toEqual({ _root: 'validation.name.minLength' });

    const fieldValidator = zodFieldValidator(z.string().email('validation.email.invalid'));
    expect(fieldValidator({ value: 'ada@example.com' })).toBeUndefined();
    expect(fieldValidator({ value: 'nope' })).toBe('validation.email.invalid');
  });
});

describe('shared validation helpers', () => {
  it('validates, parses, and formats schema errors', () => {
    expect(validate(SignInSchema, { email: 'ada@example.com', password: 'password1' }).success).toBe(
      true,
    );

    const failed = validate(SignInSchema, { email: 'nope', password: 'short' });
    expect(failed.success).toBe(false);
    expect(failed.errors?.length).toBeGreaterThan(0);

    expect(parse(SignInSchema, { email: 'ada@example.com', password: 'password1' }).email).toBe(
      'ada@example.com',
    );
    expect(safeParse(SignInSchema, { email: 'ada@example.com', password: 'password1' })).not.toBeNull();
    expect(safeParse(SignInSchema, { email: 'nope', password: 'x' })).toBeNull();

    const messages = getErrorMessages([
      { path: 'email', message: 'invalid' },
      { path: '', message: 'general' },
    ]);
    expect(messages.email).toBe('invalid');
    expect(messages.general).toBe('general');

    const api = formatApiErrors([
      { path: 'email', message: 'invalid' },
      { path: 'email', message: 'required' },
      { path: '', message: 'bad' },
    ]);
    expect(api.error).toBe('Validation failed');
    expect(api.details.email).toEqual(['invalid', 'required']);
    expect(api.details.general).toEqual(['bad']);
  });
});
