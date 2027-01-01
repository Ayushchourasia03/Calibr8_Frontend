import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Check, Clock, Coins, CreditCard, Download, Smartphone, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { qk, useCreateOrder, useOrder, useStore } from '@/api/hooks';
import { FLAGS } from '@/config';
import { fmt } from '@/lib/utils';
import { Banner, Button, Card, CardHead, EmptyState, Field, Input, List, Modal, OptionCard, PageHeader, PickDot, Query, StateIcon, Tag, useToast } from '@/components/ui';

const upiSchema = z.object({ upi: z.string().regex(/^[\w.-]{2,}@[a-zA-Z]{2,}$/, 'Enter a UPI ID like name@bank') });

/** "+10% bonus" as the coins it really adds. */
const bonusOf = ({ coins, label }) => {
  const percent = Number(/(\d+)%/.exec(label)?.[1]);
  return percent ? `+${fmt(Math.round((coins * percent) / 100))} coins (${percent}%)` : label;
};

function History({ purchases }) {
  const toast = useToast();
  return (
    <Card id="history">
      <CardHead as="h3" title="Purchase history" />
      {purchases.length === 0 ? <p className="m-0 text-[13px] text-muted">No purchases yet.</p> : (
        <List>{purchases.map((p) => <div key={p.id} className="flex w-full items-center gap-3 text-sm"><span className="grow">{p.item}<span className="block text-[13px] text-muted">{p.when} · {p.method}</span></span>{p.status === 'refunded' ? <Tag>Refunded</Tag> : <Button size="sm" variant="link" onClick={() => toast('Receipts are coming soon', { tone: 'info' })}><Download size={14} aria-hidden="true" /> Receipt</Button>}</div>)}</List>
      )}
    </Card>
  );
}

export function CheckoutPage() {
  const q = useStore();
  const [params] = useSearchParams();
  const order = useCreateOrder();
  const [method, setMethod] = useState('upi');
  const [orderId, setOrderId] = useState(null);
  const placed = useOrder(orderId);
  // paid | pending | failed: what the payment provider says, never what we hope
  const status = !orderId ? null : ['paid', 'failed'].includes(placed.data?.status) ? placed.data.status : 'pending';
  const close = () => setOrderId(null);
  const qc = useQueryClient();
  useEffect(() => {
    if (status === 'paid') [qk.me, qk.store].forEach((queryKey) => qc.invalidateQueries({ queryKey }));
  }, [status, qc]);
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(upiSchema) });

  return (
    <>
      <PageHeader crumbs={[['Store', '/store'], ['Checkout']]} title="Checkout" />
      <Query q={q}>
        {(s) => {
          const item = [...s.themes, ...s.editorLooks, ...s.avatars].find((x) => x.inr && x.id === params.get('item'));
          const coins = s.coinPacks.find((p) => p.id === params.get('pack')) ?? s.coinPacks.find((p) => p.best) ?? s.coinPacks[0];
          const pack = item ? { id: item.id, inr: item.inr, title: item.name } : coins && { ...coins, title: `${fmt(coins.coins)} coins` };
          if (!pack) {
            return (
              <div className="grid gap-4">
                <EmptyState icon={Coins} title="Coin packs are coming soon" action={<Button size="sm" to="/store">Back to the Store</Button>}><p className="m-0 mt-1 text-[13px]">Until then you earn coins by visiting each day and solving the daily question.</p></EmptyState>
                <History purchases={s.purchases} />
              </div>
            );
          }
          const pay = async () => {
            // Real flow: create order → gateway checkout → webhook credits coins exactly once → poll order status.
            try {
              const o = await order.mutateAsync({ packId: pack.id, method });
              setOrderId(o.id);
            } catch {
              /* the banner shows the reason */
            }
          };
          return (
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
              <Card>
                <CardHead title="Payment method" />
                <fieldset className="grid gap-2">
                  <legend className="sr-only">Method</legend>
                  {[['upi', Smartphone, 'UPI', 'Pay with any UPI app'], ['card', CreditCard, 'Card', 'Debit or credit']].map(([v, I, t, d]) => (
                    <OptionCard key={v} name="pm" value={v} checked={method === v} onChange={setMethod} className="flex-row items-center gap-3 p-4">
                      <span className="grid size-[42px] place-items-center rounded-[13px] bg-fill-2 text-accent-text"><I size={18} aria-hidden="true" /></span>
                      <span className="grow"><b>{t}</b><br /><span className="text-[13px] text-muted">{d}</span></span>
                      <PickDot on={method === v} />
                    </OptionCard>
                  ))}
                </fieldset>
                <form onSubmit={method === 'upi' ? handleSubmit(pay) : (e) => { e.preventDefault(); pay(); }} className="mt-6" noValidate>
                  {method === 'upi' ? (
                    <Field label="UPI ID" error={errors.upi?.message} hint="You will approve the payment in your UPI app.">{(a) => <Input {...a} placeholder="name@bank" {...register('upi')} />}</Field>
                  ) : (
                    <p className="text-[13px] text-muted">You will enter card details on the payment gateway's secure page. Calibr8 never stores card numbers.</p>
                  )}
                  {!FLAGS.payments && <Banner tone="warn" icon={AlertTriangle}>Test mode: no real money moves until the legal and compliance check is done.</Banner>}
                  {order.isError && <Banner tone="danger" className="mt-3">{order.error.message}</Banner>}
                  <div className="mt-6 flex justify-end gap-2"><Button variant="ghost" to="/store">Cancel</Button><Button type="submit" loading={order.isPending}>Pay ₹{pack.inr}</Button></div>
                </form>
              </Card>
              <aside className="flex flex-col gap-4 lg:sticky lg:top-[94px]">
                <Card>
                  <CardHead as="h3" title="Order" />
                  <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-2 text-sm"><dt className="text-muted">Item</dt><dd className="m-0 font-semibold">{pack.title}</dd>{pack.label && <><dt className="text-muted">Bonus</dt><dd className="m-0 font-semibold">{bonusOf(pack)}</dd></>}<dt className="text-muted">Total</dt><dd className="m-0 font-semibold">₹{pack.inr}.00</dd></dl>
                  <hr className="my-4 border-line" />
                  <p className="m-0 text-xs text-muted">Cosmetics and coins only. Money never buys score or rating. Credited exactly once.</p>
                </Card>
                <History purchases={s.purchases} />
              </aside>
            </div>
          );
        }}
      </Query>
      {status === 'paid' && <Modal open center onClose={close} icon={<StateIcon icon={Check} />} title="Payment successful" footer={<Button to="/store">Back to Store</Button>}><p className="text-muted">Coins were added to your balance. A receipt is in your purchase history.</p></Modal>}
      {status === 'pending' && <Modal open center onClose={close} icon={<StateIcon icon={Clock} tone="warn" />} title="Waiting for confirmation" footer={<Button variant="ghost" onClick={close}>Close</Button>}><p className="text-muted">Approve the request in your UPI app. If you already paid, coins arrive as soon as the bank confirms; you will not be charged twice.</p></Modal>}
      {status === 'failed' && <Modal open center onClose={close} icon={<StateIcon icon={X} tone="danger" />} title="Payment failed" footer={<><Button variant="ghost" to="/store">Cancel</Button><Button onClick={close}>Try again</Button></>}><p className="text-muted">Nothing was charged. Try again or use another method.</p></Modal>}
    </>
  );
}
