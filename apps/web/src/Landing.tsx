import { useState, type FormEvent } from 'react';
import { getName } from './identity';

interface Props {
  onSolo: (name: string) => void;
  onCreate: (name: string) => void;
  onJoin: (code: string, name: string) => void;
}

export function Landing({ onSolo, onCreate, onJoin }: Props) {
  const [name, setName] = useState(getName);
  const [code, setCode] = useState('');
  const hasName = name.trim().length > 0;
  const join = (e: FormEvent) => {
    e.preventDefault();
    onJoin(code, name);
  };

  return (
    <main className="screen landing">
      <h1 className="logo">Last Card</h1>
      <label className="field">
        Your name
        <input value={name} onChange={e => setName(e.target.value)} maxLength={20} autoComplete="nickname" />
      </label>
      <div className="row">
        <button className="primary" disabled={!hasName} onClick={() => onSolo(name)}>Play solo</button>
        <button disabled={!hasName} onClick={() => onCreate(name)}>Create room</button>
      </div>
      <form className="row join" onSubmit={join}>
        <label className="field">
          Room code
          <input
            value={code}
            onChange={e => setCode(e.target.value.toUpperCase())}
            maxLength={6}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <button disabled={!hasName || code.trim().length !== 4}>Join</button>
      </form>
    </main>
  );
}
