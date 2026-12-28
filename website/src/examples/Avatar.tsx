import { useState, type ChangeEvent, type CSSProperties } from 'react';
import { Avatar, type AvatarProps } from '@reglyph/chats';

export default function Profile({
  variant = 'circle',
}: Pick<AvatarProps, 'variant'>) {
  const [name, setName] = useState('Ari Kim');

  function changeName(event: ChangeEvent<HTMLInputElement>) {
    setName(event.currentTarget.value);
  }

  return (
    <div style={profileStyle}>
      <Avatar name={name} variant={variant} size={56} />
      <label style={labelStyle}>
        Name
        <input style={inputStyle} value={name} onChange={changeName} />
      </label>
    </div>
  );
}

const profileStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '1rem',
};

const labelStyle: CSSProperties = {
  display: 'grid',
  gap: 4,
  minWidth: 0,
  fontWeight: 600,
};

const inputStyle: CSSProperties = {
  minWidth: 0,
  padding: '0.5rem 0.75rem',
  border: '1px solid var(--rg-border, #aaa)',
  borderRadius: 8,
  background: 'var(--rg-surface, Canvas)',
  color: 'var(--rg-text, CanvasText)',
  font: 'inherit',
  fontWeight: 400,
};
