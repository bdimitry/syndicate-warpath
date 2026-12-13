import React from 'react';
import { rationale } from './rationale';
import './why.css';

export default function Why({ lang, children }) {
  if (!children) return null;
  return <details className="why-box"><summary>{rationale[lang].label}</summary><p>{children}</p></details>;
}
