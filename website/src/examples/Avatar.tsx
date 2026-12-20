import { useState } from 'react';
import { Avatar, type AvatarProps } from '@reglyph/chats';

export default function Profile({ variant }: Pick<AvatarProps, 'variant'>) {
  const [name, setName] = useState('Ari Kim');

  return (
    <div className="rg-example-profile">
      <Avatar name={name} variant={variant} size={56} />
      <label>
        Name
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
    </div>
  );
}
