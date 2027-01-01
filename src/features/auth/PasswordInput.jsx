import { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { Input } from '@/components/ui';

export function PasswordInput({ field, ...rest }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...rest} {...field} icon={Lock} type={show ? 'text' : 'password'} className="pr-11" />
      <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-fill hover:text-fg">
        {show ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
      </button>
    </div>
  );
}
