'use client';

import { forwardRef, InputHTMLAttributes } from 'react';
import styles from './Input.module.scss';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, className = '', id, ...props }, ref) => {
    const inputId = id || `input-${label?.toLowerCase().replace(/\s/g, '-')}`;

    return (
      <div className={`${styles.input} ${className}`}>
        {label && (
          <label htmlFor={inputId} className={styles.input__label}>
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`${styles.input__field} ${error ? styles['input__field--error'] : ''}`}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : undefined}
          {...props}
        />
        {error && (
          <span id={`${inputId}-error`} className={styles.input__error}>
            {error}
          </span>
        )}
        {helperText && !error && (
          <span className={styles.input__helper}>{helperText}</span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
