import React, { forwardRef } from 'react';
import { ChevronDown } from 'react-bootstrap-icons';
import '../assets/styles/select-field.css';

type SelectFieldProps = Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'multiple' | 'size'> & {
  wrapperClassName?: string;
};

const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField(
  { children, className = '', wrapperClassName = '', ...props },
  ref
) {
  return (
    <span className={`app-select ${wrapperClassName}`.trim()}>
      <select {...props} ref={ref} className={`app-select-control ${className}`.trim()}>
        {children}
      </select>
      <ChevronDown size={16} aria-hidden="true" focusable="false" />
    </span>
  );
});

export default SelectField;
