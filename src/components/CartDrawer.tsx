import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { maxOrderQty, openPreorderDates } from '../lib/catalog';
import { OrderValidationError, placeOrder } from '../lib/orders';
import { CartItem, CustomerDetails, OrderType, StoreSettings } from '../types/menu';
import { formatRupiah } from '../utils/format';
import { DishImage } from './DishImage';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  settings: StoreSettings;
  onClose: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onUpdateNote: (id: string, note: string) => void;
}

const CUSTOMER_STORAGE_KEY = 'bakeawayy_cake_customer_v1';
const NOTE_MAX_LENGTH = 120;

function loadSavedCustomer(): CustomerDetails {
  try {
    const raw = window.localStorage.getItem(CUSTOMER_STORAGE_KEY);
    if (!raw) return { name: '', address: '' };
    const parsed = JSON.parse(raw);
    return {
      name: typeof parsed?.name === 'string' ? parsed.name : '',
      address: typeof parsed?.address === 'string' ? parsed.address : '',
    };
  } catch {
    return { name: '', address: '' };
  }
}

function saveCustomer(details: CustomerDetails) {
  try {
    window.localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(details));
  } catch {
    // Ignore storage errors (private mode, quota)
  }
}

function optionGridStyle(count: number) {
  return { gridTemplateColumns: `repeat(${Math.min(Math.max(count, 1), 3)}, minmax(0, 1fr))` };
}

function timeToMinutes(value: string): number {
  const [h, m] = value.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

function getJakartaDateInfo(openTime: string, closeTime: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  const year = Number(get('year'));
  const month = Number(get('month'));
  const day = Number(get('day'));
  const hour = Number(get('hour')) % 24;
  const nowMinutes = hour * 60 + Number(get('minute'));

  const todayStr = `${get('year')}-${get('month')}-${get('day')}`;
  const tomorrow = new Date(Date.UTC(year, month - 1, day + 1));
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);
  const isBeforeOpen = nowMinutes < timeToMinutes(openTime);
  const isStoreOpen = !isBeforeOpen && nowMinutes < timeToMinutes(closeTime);

  return { todayStr, tomorrowStr, isStoreOpen, isBeforeOpen };
}

function formatReadableDate(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function CartDrawer({
  isOpen,
  items,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onUpdateNote,
}: CartDrawerProps) {
  const { todayStr, tomorrowStr, isStoreOpen, isBeforeOpen } = getJakartaDateInfo(
    settings.open_time,
    settings.close_time
  );
  // Items ordered beyond their stock can only be pre-ordered.
  const needsPreorder = items.some((entry) => entry.quantity > entry.menu.stock);
  const canOrderToday = isStoreOpen && settings.today_orders_enabled && !needsPreorder;
  // null: any date from tomorrow. Otherwise only these dates (may be empty).
  const poDates = openPreorderDates(settings, tomorrowStr);
  const preorderClosed = poDates !== null && poDates.length === 0;
  const poDateList = (poDates ?? []).map(formatReadableDate).join(', ');
  // Shown above the customer details, so customers see why "Order Today"
  // is unavailable before they reach the schedule buttons.
  const preorderLine =
    poDates === null
      ? ''
      : poDates.length
        ? `Pre-orders are open for ${poDateList} only.`
        : 'Pre-orders are closed for now.';
  const storeNotice: { title: string; body: string } | null = !isStoreOpen
    ? isBeforeOpen
      ? {
          title: "We're not open yet",
          body: `Order Today opens at ${settings.open_time} WIB. ${preorderLine || 'You can pre-order for tomorrow or later right now.'}`,
        }
      : {
          title: "We're closed for today",
          body: `Order Today is back tomorrow at ${settings.open_time} WIB. ${preorderLine || 'Pre-orders are still open.'}`,
        }
    : !settings.today_orders_enabled
      ? {
          title: 'No same-day orders today',
          body: `We're not taking Order Today orders today. ${preorderLine || 'You can still pre-order for another day.'}`,
        }
      : needsPreorder
        ? {
            title: 'This order will be a pre-order',
            body: `Some items are more than today's stock, so they can only be pre-ordered. ${preorderLine}`.trim(),
          }
        : null;

  const [customerName, setCustomerName] = useState(() => loadSavedCustomer().name);
  const [address, setAddress] = useState(() => loadSavedCustomer().address);
  const [orderType, setOrderType] = useState<OrderType>(() =>
    canOrderToday ? 'Order Today' : 'Pre-Order'
  );
  const [preOrderDate, setPreOrderDate] = useState<string>(tomorrowStr);
  const [paymentChoice, setPaymentChoice] = useState('');
  const [deliveryChoice, setDeliveryChoice] = useState('');
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [dateError, setDateError] = useState<string | undefined>(undefined);
  const [addressError, setAddressError] = useState<string | undefined>(undefined);
  const [generatedOrder, setGeneratedOrder] = useState<{
    url: string;
    message: string;
    code?: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | undefined>(undefined);
  // The last saved order, so tapping the button again does not save a duplicate.
  const [savedOrder, setSavedOrder] = useState<{ signature: string; code: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const addressInputRef = useRef<HTMLTextAreaElement>(null);
  // Fall back to the first option when nothing is chosen yet or the admin
  // removed the chosen option.
  const paymentMethod = settings.payment_methods.includes(paymentChoice)
    ? paymentChoice
    : (settings.payment_methods[0] ?? '');
  const selectedDelivery =
    settings.delivery_options.find((o) => o.name === deliveryChoice) ??
    settings.delivery_options.find((o) => !o.requires_address) ??
    settings.delivery_options[0];
  const pickupDelivery = selectedDelivery?.name ?? '';
  const isDelivery = Boolean(selectedDelivery?.requires_address);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const grandTotal = items.reduce((sum, item) => sum + item.menu.price * item.quantity, 0);

  useEffect(() => {
    if (!isOpen) {
      setGeneratedOrder(null);
      setCopied(false);
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const activeOrderType: OrderType =
    orderType === 'Order Today' && !canOrderToday ? 'Pre-Order' : orderType;
  // With set pre-order dates, keep the choice on one of them.
  const activePreOrderDate =
    poDates === null ? preOrderDate : poDates.includes(preOrderDate) ? preOrderDate : (poDates[0] ?? '');

  const buildWhatsAppMessage = (orderCode?: string): string => {
    const itemLines = items
      .map((entry, idx) => {
        const subtotal = entry.menu.price * entry.quantity;
        const line = `${idx + 1}. ${entry.menu.name} × ${entry.quantity} — ${formatRupiah(subtotal)}`;
        const note = entry.note.trim();
        return note ? `${line}\n    Note: ${note}` : line;
      })
      .join('\n');

    const scheduleLabel =
      activeOrderType === 'Order Today'
        ? `Order Today (${formatReadableDate(todayStr)})`
        : `Pre-Order (${formatReadableDate(activePreOrderDate)})`;

    return [
      'NEW ORDER — BAKEAWAY CAKE',
      ...(orderCode ? [`Order ID: ${orderCode}`] : []),
      '',
      'Menu Ordered:',
      itemLines,
      '',
      `Total: ${formatRupiah(grandTotal)}`,
      '',
      '',
      'Customer Details:',
      `•  Name: ${customerName.trim()}`,
      `•  Order: ${scheduleLabel}`,
      `•  Payment: ${paymentMethod}`,
      `•  Pickup/Delivery: ${pickupDelivery}`,
      ...(isDelivery ? [`•  Address: ${address.trim()}`] : []),
      '',
      'Thank you for ordering from Bakeaway Cake! 💜',
    ].join('\n');
  };

  const handleCheckout = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    if (!customerName.trim()) {
      setNameError('Please enter your name.');
      nameInputRef.current?.focus();
      return;
    }

    if (activeOrderType === 'Pre-Order' && preorderClosed) {
      setDateError('Pre-orders are closed for now.');
      return;
    }
    if (
      activeOrderType === 'Pre-Order' &&
      (!activePreOrderDate || activePreOrderDate < tomorrowStr)
    ) {
      setDateError('Please select a valid pre-order date (starting tomorrow).');
      return;
    }

    if (isDelivery && !address.trim()) {
      setAddressError('Please enter your delivery address.');
      addressInputRef.current?.focus();
      return;
    }

    setNameError(undefined);
    setDateError(undefined);
    setAddressError(undefined);
    setSubmitError(undefined);
    saveCustomer({ name: customerName.trim(), address: address.trim() });

    const newOrder = {
      customer_name: customerName.trim(),
      address: isDelivery ? address.trim() : '',
      order_type: activeOrderType,
      order_date: activeOrderType === 'Order Today' ? todayStr : activePreOrderDate,
      payment_method: paymentMethod,
      delivery_method: pickupDelivery,
      items: items.map((entry) => ({
        menu_id: entry.menu.id,
        quantity: entry.quantity,
        note: entry.note.trim(),
      })),
    };
    const signature = JSON.stringify(newOrder);

    // Open the WhatsApp tab during the tap itself; browsers block tabs opened
    // after waiting for the network.
    const popup = window.open('', '_blank');
    if (popup) popup.opener = null;

    let code = savedOrder?.signature === signature ? savedOrder.code : undefined;
    if (!code) {
      setIsSubmitting(true);
      try {
        const result = await placeOrder(newOrder);
        code = result.code;
        setSavedOrder({ signature, code });
      } catch (err) {
        if (err instanceof OrderValidationError) {
          popup?.close();
          setSubmitError(err.message);
          setIsSubmitting(false);
          return;
        }
        // Could not reach the server: still send the order through WhatsApp.
      }
      setIsSubmitting(false);
    }

    const message = buildWhatsAppMessage(code);
    const url = `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(message)}`;
    setGeneratedOrder({ url, message, code });

    if (popup) {
      popup.location.href = url;
    } else {
      window.location.href = url;
    }
  };

  const handleCopySummary = async () => {
    if (!generatedOrder) return;
    try {
      await navigator.clipboard.writeText(generatedOrder.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#F8F6FC] text-[#1E1B2E]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-summary-title"
    >
      <header className="border-b border-[#5B56A3]/20 bg-[#5B56A3] text-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to Menu"
              className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full border border-white/30 text-white transition-colors hover:bg-white/15 shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <h2 id="order-summary-title" className="font-sans text-[18px] font-semibold text-white">
              Order Summary
            </h2>
          </div>

          <div className="text-right hidden sm:block">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="text-xs font-medium text-white/85 underline-offset-4 hover:text-white hover:underline cursor-pointer"
              >
                Clear bag
              </button>
            )}
          </div>
        </div>
      </header>

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#EFEBF8] text-[#5B56A3]">
            <ShoppingBag className="h-7 w-7" aria-hidden="true" />
          </div>
          <h3 className="mt-5 font-sans text-[26px] font-medium text-[#1E1B2E]">
            Your order bag is empty
          </h3>
          <p className="mt-2 max-w-sm text-[13px] text-[#5C5675]">
            Pick your favorite cookies, salt bread, donuts, or Basque burnt cheesecake to start ordering.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-6 min-h-[44px] rounded-[50px] bg-[#5B56A3] px-7 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#46418A] cursor-pointer"
          >
            Browse Bakeawayy Menu
          </button>
        </div>
      ) : (
        <form onSubmit={handleCheckout} noValidate className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-12 lg:gap-8 lg:px-8">
              <div className="space-y-4 lg:col-span-7">
                <div className="flex items-center justify-between border-b border-[#5B56A3]/20 pb-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#5B56A3]">
                    Selected Items ({totalItems})
                  </span>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="text-xs font-medium text-[#5C5675] underline-offset-4 hover:text-[#5B56A3] hover:underline sm:hidden cursor-pointer"
                  >
                    Clear bag
                  </button>
                </div>

                {items.map((entry) => {
                  const lineTotal = entry.menu.price * entry.quantity;
                  return (
                    <div
                      key={entry.menu.id}
                      className="rounded-[22px] bg-[#EFEBF8] p-4 sm:p-5"
                    >
                      <div className="flex gap-4">
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-[14px] bg-[#E3DCF2]">
                          <DishImage
                            src={entry.menu.image_url}
                            alt={entry.menu.name}
                            category={entry.menu.category}
                            isReady={entry.menu.is_ready}
                            crop={entry.menu.image_crop}
                            compact
                            className="h-full w-full"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#5B56A3]">
                                {entry.menu.category}
                              </span>
                              <h3 className="truncate text-[14px] font-semibold text-[#1E1B2E]">
                                {entry.menu.name}
                              </h3>
                              <p className="mt-0.5 tabular-nums text-xs text-[#5C5675]">
                                {formatRupiah(entry.menu.price)}
                                {entry.quantity > entry.menu.stock && (
                                  <span className="ml-2 rounded-[4px] bg-[#6B2E78] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-white">
                                    Pre-order
                                  </span>
                                )}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(entry.menu.id)}
                              aria-label={`Remove ${entry.menu.name}`}
                              className="-mr-2 -mt-1 flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full text-[#5C5675] transition-colors hover:text-[#5B56A3] cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-3">
                            <div
                              className="inline-flex items-center rounded-[50px] border border-[#5B56A3]/20 bg-white"
                              role="group"
                              aria-label={`Adjust quantity for ${entry.menu.name}`}
                            >
                              <button
                                type="button"
                                onClick={() => onUpdateQty(entry.menu.id, -1)}
                                aria-label={`Decrease ${entry.menu.name}`}
                                className="flex h-[40px] w-[40px] items-center justify-center rounded-l-[50px] text-[#1E1B2E] transition-colors hover:text-[#5B56A3] cursor-pointer"
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <span className="min-w-[28px] text-center tabular-nums text-sm font-semibold">
                                {entry.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={entry.quantity >= maxOrderQty(entry.menu)}
                                onClick={() => onUpdateQty(entry.menu.id, 1)}
                                aria-label={`Increase ${entry.menu.name}`}
                                className={`flex h-[40px] w-[40px] items-center justify-center rounded-r-[50px] transition-colors ${
                                  entry.quantity >= maxOrderQty(entry.menu)
                                    ? 'text-[#5C5675]/40 cursor-not-allowed'
                                    : 'text-[#1E1B2E] hover:text-[#5B56A3] cursor-pointer'
                                }`}
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>

                            <span className="tabular-nums text-base font-semibold text-[#1E1B2E]">
                              {formatRupiah(lineTotal)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <label htmlFor={`note-${entry.menu.id}`} className="sr-only">
                        Note for {entry.menu.name}
                      </label>
                      <input
                        id={`note-${entry.menu.id}`}
                        type="text"
                        value={entry.note}
                        maxLength={NOTE_MAX_LENGTH}
                        onChange={(e) => onUpdateNote(entry.menu.id, e.target.value)}
                        placeholder="Add a note (optional), e.g. gift box, warm up"
                        className="mt-3 min-h-[40px] w-full rounded-[50px] border border-[#5B56A3]/20 bg-white px-4 py-2 text-xs text-[#1E1B2E] placeholder:text-[#5C5675]/70 focus:border-[#5B56A3] focus:outline-none"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="lg:col-span-5">
                <div className="sticky top-6 space-y-3">
                  {storeNotice ? (
                    <div
                      role="status"
                      className="flex gap-3 rounded-[25px] border border-[#6B2E78]/20 bg-white p-4 sm:p-5"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#6B2E78]/10 text-[#6B2E78]">
                        <Clock className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1E1B2E]">{storeNotice.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#5C5675]">
                          {storeNotice.body}
                        </p>
                        <p className="mt-2 inline-flex rounded-full bg-[#EFEBF8] px-2.5 py-1 font-mono text-[10px] text-[#5B56A3]">
                          Open hours {settings.open_time}–{settings.close_time} WIB
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div
                      role="status"
                      className="flex items-center gap-2 rounded-[50px] bg-white px-4 py-2.5 text-xs text-[#1E1B2E]"
                    >
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#2E9E6B]" aria-hidden="true" />
                      <span>
                        <span className="font-semibold">Open now</span> · Order Today until{' '}
                        {settings.close_time} WIB
                      </span>
                    </div>
                  )}
                <div className="space-y-5 rounded-[25px] bg-[#EFEBF8] p-5 sm:p-6">
                  <div className="border-b border-[#5B56A3]/20 pb-2">
                    <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#5B56A3]">
                      Customer Details
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="customer-name"
                        className="block text-xs font-semibold text-[#1E1B2E]"
                      >
                        Name <span className="text-[#6B2E78]">*</span>
                      </label>
                      <input
                        ref={nameInputRef}
                        id="customer-name"
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          if (nameError) setNameError(undefined);
                        }}
                        placeholder="Enter your name"
                        className={`mt-1.5 min-h-[44px] w-full rounded-[50px] border bg-white px-4 py-2.5 text-[13px] text-[#1E1B2E] placeholder:text-[#5C5675]/70 focus:outline-none ${
                          nameError
                            ? 'border-[#6B2E78] ring-1 ring-[#6B2E78]'
                            : 'border-[#5B56A3]/20 focus:border-[#5B56A3]'
                        }`}
                      />
                      {nameError && (
                        <p className="mt-1 text-xs font-medium text-[#6B2E78]">{nameError}</p>
                      )}
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-[#1E1B2E]">
                        Order Schedule <span className="text-[#6B2E78]">*</span>
                      </span>
                      <div
                        className="mt-1.5 grid grid-cols-2 gap-2.5"
                        role="radiogroup"
                        aria-label="Order Schedule"
                      >
                        <button
                          type="button"
                          role="radio"
                          disabled={!canOrderToday}
                          aria-checked={activeOrderType === 'Order Today'}
                          onClick={() => {
                            if (!canOrderToday) return;
                            setOrderType('Order Today');
                            setDateError(undefined);
                          }}
                          className={`min-h-[44px] rounded-[50px] border px-3 py-2 text-[13px] font-medium transition-colors whitespace-nowrap ${
                            !canOrderToday
                              ? 'border-[#1E1B2E]/10 bg-white/60 text-[#5C5675]/60 cursor-not-allowed'
                              : activeOrderType === 'Order Today'
                                ? 'border-[#5B56A3] bg-[#5B56A3] text-white cursor-pointer'
                                : 'border-[#5B56A3]/20 bg-white text-[#1E1B2E] hover:border-[#5B56A3] cursor-pointer'
                          }`}
                        >
                          Order Today
                        </button>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={activeOrderType === 'Pre-Order'}
                          disabled={preorderClosed && canOrderToday}
                          onClick={() => {
                            if (preorderClosed && canOrderToday) return;
                            setOrderType('Pre-Order');
                            if (!preOrderDate || preOrderDate < tomorrowStr) {
                              setPreOrderDate(tomorrowStr);
                            }
                            setDateError(undefined);
                          }}
                          className={`min-h-[44px] rounded-[50px] border px-3 py-2 text-[13px] font-medium transition-colors whitespace-nowrap ${
                            preorderClosed && canOrderToday
                              ? 'border-[#1E1B2E]/10 bg-white/60 text-[#5C5675]/60 cursor-not-allowed'
                              : activeOrderType === 'Pre-Order'
                                ? 'border-[#5B56A3] bg-[#5B56A3] text-white cursor-pointer'
                                : 'border-[#5B56A3]/20 bg-white text-[#1E1B2E] hover:border-[#5B56A3] cursor-pointer'
                          }`}
                        >
                          Pre-Order
                        </button>
                      </div>

                      {activeOrderType === 'Order Today' ? (
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#5C5675]">
                          <Calendar className="h-3.5 w-3.5 text-[#5B56A3]" aria-hidden="true" />
                          <span>Today, {formatReadableDate(todayStr)}</span>
                        </p>
                      ) : (
                        <div className="mt-2.5">
                          {poDates === null ? (
                            <>
                            <label
                              htmlFor="preorder-date"
                              className="block text-xs font-semibold text-[#1E1B2E]"
                            >
                              Pre-Order Date <span className="text-[#6B2E78]">*</span>
                            </label>
                            <input
                              id="preorder-date"
                              type="date"
                              required
                              min={tomorrowStr}
                              value={preOrderDate}
                              onChange={(e) => {
                                setPreOrderDate(e.target.value);
                                if (dateError) setDateError(undefined);
                              }}
                              className={`mt-1.5 min-h-[44px] w-full rounded-[50px] border bg-white px-4 py-2.5 text-[13px] text-[#1E1B2E] focus:outline-none ${
                                dateError
                                  ? 'border-[#6B2E78] ring-1 ring-[#6B2E78]'
                                  : 'border-[#5B56A3]/20 focus:border-[#5B56A3]'
                              }`}
                            />
                            </>
                          ) : preorderClosed ? (
                            <p className="rounded-[18px] border border-[#6B2E78]/20 bg-white px-4 py-3 text-xs text-[#6B2E78]">
                              Pre-orders are closed for now. Please check back later.
                            </p>
                          ) : (
                            <>
                              <span className="block text-xs font-semibold text-[#1E1B2E]">
                                Pre-Order Date <span className="text-[#6B2E78]">*</span>
                              </span>
                              <div
                                className="mt-1.5 flex flex-wrap gap-2"
                                role="radiogroup"
                                aria-label="Pre-Order Date"
                              >
                                {poDates.map((d) => (
                                  <button
                                    key={d}
                                    type="button"
                                    role="radio"
                                    aria-checked={activePreOrderDate === d}
                                    onClick={() => {
                                      setPreOrderDate(d);
                                      if (dateError) setDateError(undefined);
                                    }}
                                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[50px] border px-4 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                                      activePreOrderDate === d
                                        ? 'border-[#5B56A3] bg-[#5B56A3] text-white'
                                        : 'border-[#5B56A3]/20 bg-white text-[#1E1B2E] hover:border-[#5B56A3]'
                                    }`}
                                  >
                                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                                    {formatReadableDate(d)}
                                  </button>
                                ))}
                              </div>
                              <p className="mt-1.5 text-xs text-[#5C5675]">
                                {poDates.length === 1
                                  ? 'Pre-orders are only open for this date.'
                                  : 'Pre-orders are only open for these dates.'}
                              </p>
                            </>
                          )}
                          {dateError && (
                            <p className="mt-1 text-xs font-medium text-[#6B2E78]">{dateError}</p>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-[#1E1B2E]">
                        Payment <span className="text-[#6B2E78]">*</span>
                      </span>
                      <div
                        className="mt-1.5 grid gap-2.5"
                        style={optionGridStyle(settings.payment_methods.length)}
                        role="radiogroup"
                        aria-label="Payment Method"
                      >
                        {settings.payment_methods.map((option) => {
                          const active = paymentMethod === option;
                          return (
                            <button
                              key={option}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setPaymentChoice(option)}
                              className={`min-h-[44px] rounded-[50px] border px-4 py-2 text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                active
                                  ? 'border-[#5B56A3] bg-[#5B56A3] text-white'
                                  : 'border-[#5B56A3]/20 bg-white text-[#1E1B2E] hover:border-[#5B56A3]'
                              }`}
                            >
                              {option}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-[#1E1B2E]">
                        Pickup/Delivery <span className="text-[#6B2E78]">*</span>
                      </span>
                      <div
                        className="mt-1.5 grid gap-2"
                        style={optionGridStyle(settings.delivery_options.length)}
                        role="radiogroup"
                        aria-label="Pickup or Delivery Method"
                      >
                        {settings.delivery_options.map(({ name: option }) => {
                          const active = pickupDelivery === option;
                          return (
                            <button
                              key={option}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => {
                                setDeliveryChoice(option);
                                setAddressError(undefined);
                              }}
                              className={`min-h-[44px] rounded-[50px] border px-2.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                active
                                  ? 'border-[#5B56A3] bg-[#5B56A3] text-white'
                                  : 'border-[#5B56A3]/20 bg-white text-[#1E1B2E] hover:border-[#5B56A3]'
                              }`}
                            >
                              {option}
                            </button>
                          );
                        })}
                      </div>

                      {isDelivery ? (
                        <div className="mt-2.5">
                          <label
                            htmlFor="delivery-address"
                            className="block text-xs font-semibold text-[#1E1B2E]"
                          >
                            Delivery Address <span className="text-[#6B2E78]">*</span>
                          </label>
                          <textarea
                            ref={addressInputRef}
                            id="delivery-address"
                            required
                            rows={3}
                            value={address}
                            onChange={(e) => {
                              setAddress(e.target.value);
                              if (addressError) setAddressError(undefined);
                            }}
                            placeholder="Street, house number, area, landmark"
                            className={`mt-1.5 w-full resize-none rounded-[20px] border bg-white px-4 py-2.5 text-[13px] text-[#1E1B2E] placeholder:text-[#5C5675]/70 focus:outline-none ${
                              addressError
                                ? 'border-[#6B2E78] ring-1 ring-[#6B2E78]'
                                : 'border-[#5B56A3]/20 focus:border-[#5B56A3]'
                            }`}
                          />
                          {addressError && (
                            <p className="mt-1 text-xs font-medium text-[#6B2E78]">{addressError}</p>
                          )}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="border-t border-[#5B56A3]/15 pt-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[13px] font-medium text-[#5C5675]">
                        Grand Total ({totalItems} {totalItems === 1 ? 'item' : 'items'})
                      </span>
                      <span className="tabular-nums text-[18px] font-bold text-[#1E1B2E]">
                        {formatRupiah(grandTotal)}
                      </span>
                    </div>

                    {submitError && (
                      <p role="alert" className="mt-3 text-xs font-medium text-[#6B2E78]">
                        {submitError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="mt-4 hidden lg:flex disabled:opacity-70 min-h-[48px] w-full items-center justify-center gap-2 rounded-[50px] bg-[#5B56A3] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#46418A] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B56A3] cursor-pointer"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>{isSubmitting ? 'Saving order…' : 'Order via WhatsApp'}</span>
                    </button>
                  </div>

                  {generatedOrder && (
                    <div className="rounded-[18px] border border-[#5B56A3]/30 bg-white p-4">
                      <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5B56A3]">
                        WhatsApp Order Ready
                      </p>
                      {generatedOrder.code && (
                        <p className="mt-1 text-sm font-semibold text-[#1E1B2E]">
                          Order ID: <span className="font-mono">{generatedOrder.code}</span>
                        </p>
                      )}
                      <p className="mt-1 text-xs leading-relaxed text-[#5C5675]">
                        If WhatsApp did not open automatically, tap below or copy your order text.
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <a
                          href={generatedOrder.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[50px] bg-[#5B56A3] px-4 py-2 text-xs font-medium text-white hover:bg-[#46418A]"
                        >
                          <span>Open WhatsApp</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={handleCopySummary}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[50px] border border-[#5B56A3]/25 bg-[#F8F6FC] px-4 py-2 text-xs font-medium text-[#1E1B2E] hover:border-[#5B56A3] hover:text-[#5B56A3] cursor-pointer"
                        >
                          {copied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#5B56A3]" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copy Text</span>
                            </>
                          )}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClearCart();
                          onClose();
                        }}
                        className="mt-3 text-xs font-medium text-[#5C5675] underline-offset-4 hover:text-[#5B56A3] hover:underline cursor-pointer"
                      >
                        Order sent? Clear bag &amp; start a new order
                      </button>
                    </div>
                  )}
                </div>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-[#5B56A3]/15 bg-white px-4 py-3.5 lg:hidden">
            <div className="mx-auto max-w-5xl">
              {submitError && (
                <p role="alert" className="mb-2 text-xs font-medium text-[#6B2E78]">
                  {submitError}
                </p>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="disabled:opacity-70 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[50px] bg-[#5B56A3] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#46418A] active:scale-[0.98] cursor-pointer"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>{isSubmitting ? 'Saving order…' : 'Order via WhatsApp'}</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
