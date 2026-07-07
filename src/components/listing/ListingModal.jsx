import React, { useState, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { X, Zap, CheckCircle, AlertCircle, Loader2, Copy, Check, Wallet, ImagePlus, Trash2 } from 'lucide-react';

const PAYMENT_ADDRESS = 'DrJkJezfZg88VPKVyGFAtmyHwr7D8opQyF7B3X9gU6iV';
const PAYMENT_AMOUNT = '0.2';

export default function ListingModal({ user, onClose, onOptimisticAdd }) {
  const [form, setForm] = useState({
    ticker: '', dexscreener_api: '', name: '', description: '',
    website_url: '', twitter_url: '',
  });
  const [listingType, setListingType] = useState('free');
  const [txHash, setTxHash] = useState('');
  const [screenshot, setScreenshot] = useState(null); // { file, previewUrl }
  const [step, setStep] = useState('form'); // 'form' | 'payment' | 'success'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const hasSolanaAddress = !!user?.solana_address;

  const copyAddress = () => {
    navigator.clipboard.writeText(PAYMENT_ADDRESS);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const validateForm = () => {
    if (!form.ticker || !form.dexscreener_api) {
      setError('Ticker and DexScreener URL are required.');
      return false;
    }
    if (listingType === 'paid' && !hasSolanaAddress) {
      setError('You must add your Solana wallet address in your Profile before submitting a paid listing.');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    setError('');
    if (!validateForm()) return;
    if (listingType === 'paid') {
      setStep('payment');
    } else {
      handleSubmitFree();
    }
  };

  const handleSubmitFree = async () => {
    setLoading(true);
    setError('');
    const data = {
      ...form,
      type: 'free',
      status: 'pending',
      paid: false,
      submitter_email: user.email,
      submitter_name: user.full_name,
    };
    if (onOptimisticAdd) onOptimisticAdd({ ...data, id: `optimistic-${Date.now()}`, created_date: new Date().toISOString() });
    await base44.entities.Listing.create(data);
    setLoading(false);
    setStep('success');
  };

  const handleScreenshotChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScreenshot({ file, previewUrl: URL.createObjectURL(file) });
  };

  const handleSubmitPaid = async () => {
    if (!txHash.trim() && !screenshot) {
      setError('Please enter your transaction hash or upload a payment screenshot.');
      return;
    }
    setLoading(true);
    setError('');
    let screenshotUrl = '';
    if (screenshot?.file) {
      const { file_url } = await base44.integrations.Core.UploadFile({ file: screenshot.file });
      screenshotUrl = file_url;
    }
    await base44.entities.Listing.create({
      ...form,
      type: 'paid',
      status: 'pending',
      paid: false,
      submitter_email: user.email,
      submitter_name: user.full_name,
      submitter_solana_address: user.solana_address,
      tx_hash: txHash.trim(),
      payment_screenshot_url: screenshotUrl,
    });
    setLoading(false);
    setStep('success');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-card border border-orange-500/20 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border/40">
          <div>
            <h2 className="text-lg font-bold text-foreground">Submit a Listing</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Get your coin listed on FRANCOTRACKER</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-secondary transition-colors">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {/* SUCCESS */}
        {step === 'success' && (
          <div className="p-8 text-center">
            <CheckCircle className="w-14 h-14 text-emerald-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-foreground mb-2">Listing Submitted!</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {listingType === 'paid'
                ? 'Your paid listing is pending admin verification of your payment. Once confirmed, your listing will be approved and go live.'
                : 'Your listing is under review. Admin will manually check and approve it.'}
            </p>
            <div className="mt-4 px-4 py-3 bg-secondary/50 rounded-xl text-xs text-muted-foreground">
              Status: <span className="font-bold text-amber-400">Pending</span> → will change to <span className="font-bold text-emerald-400">Approved</span> after admin review.
            </div>
            <button onClick={onClose} className="mt-6 px-6 py-2.5 bg-orange-500 hover:bg-orange-400 text-black font-bold rounded-xl transition-all text-sm">
              Got it
            </button>
          </div>
        )}

        {/* PAYMENT STEP (paid) */}
        {step === 'payment' && (
          <div className="p-5 space-y-4">
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 space-y-3">
              <p className="text-sm font-bold text-amber-400 flex items-center gap-2">
                <Zap className="w-4 h-4" /> Send Payment to Get Priority Listed
              </p>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Amount</p>
                <p className="text-lg font-black text-foreground">{PAYMENT_AMOUNT} SOL</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Send to this Solana address</p>
                <div className="flex items-center gap-2 bg-background rounded-lg px-3 py-2 border border-border">
                  <span className="text-xs font-mono text-foreground break-all flex-1">{PAYMENT_ADDRESS}</span>
                  <button onClick={copyAddress} className="flex-shrink-0 text-muted-foreground hover:text-orange-400 transition-colors">
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Your registered wallet</p>
                <p className="text-xs font-mono text-emerald-400 bg-emerald-500/10 rounded px-2 py-1">{user.solana_address}</p>
              </div>
              <p className="text-[11px] text-muted-foreground/80">
                ⚠️ Payment must be sent <span className="text-foreground font-semibold">from your registered wallet above</span>. Admin will verify the transaction before approving.
              </p>
            </div>

            <div>
              <label className="text-xs text-muted-foreground font-medium block mb-1">Transaction Hash / Signature</label>
              <input
                value={txHash}
                onChange={e => setTxHash(e.target.value)}
                className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-orange-500/60 font-mono"
                placeholder="Paste your Solana tx signature here..."
              />
              <p className="text-[10px] text-muted-foreground mt-1">Paste the transaction signature from your wallet app.</p>
            </div>

            {/* Screenshot upload */}
            <div>
              <label className="text-xs text-muted-foreground font-medium block mb-1">Payment Screenshot *</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleScreenshotChange}
              />
              {!screenshot ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex flex-col items-center justify-center gap-2 py-6 rounded-xl border-2 border-dashed border-border hover:border-amber-500/50 hover:bg-amber-500/5 transition-all text-muted-foreground hover:text-amber-400"
                >
                  <ImagePlus className="w-7 h-7" />
                  <span className="text-xs font-semibold">Upload screenshot of your transfer</span>
                  <span className="text-[10px]">PNG, JPG, WEBP supported</span>
                </button>
              ) : (
                <div className="relative rounded-xl overflow-hidden border border-amber-500/30">
                  <img src={screenshot.previewUrl} alt="Payment proof" className="w-full max-h-52 object-contain bg-secondary" />
                  <button
                    type="button"
                    onClick={() => { setScreenshot(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <div className="px-3 py-1.5 bg-emerald-500/10 text-emerald-400 text-[11px] font-semibold">
                    Screenshot uploaded ✓
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={() => setStep('form')} className="flex-1 py-2.5 rounded-xl border border-border text-muted-foreground hover:bg-secondary text-sm font-semibold transition-all">
                Back
              </button>
              <button onClick={handleSubmitPaid} disabled={loading} className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                Submit & Await Approval
              </button>
            </div>
          </div>
        )}

        {/* FORM STEP */}
        {step === 'form' && (
          <div className="p-5 space-y-4">
            {/* Listing Type */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setListingType('free')}
                className={`p-3 rounded-xl border text-left transition-all ${listingType === 'free' ? 'border-orange-500 bg-orange-500/10' : 'border-border hover:border-border/80'}`}
              >
                <div className="font-semibold text-sm text-foreground">Free Listing</div>
                <div className="text-xs text-muted-foreground mt-1">Admin review · 24–48h</div>
              </button>
              <button
                onClick={() => setListingType('paid')}
                className={`p-3 rounded-xl border text-left transition-all relative overflow-hidden ${listingType === 'paid' ? 'border-amber-400 bg-amber-500/10' : 'border-border hover:border-border/80'}`}
              >
                <div className="font-semibold text-sm text-foreground flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-amber-400" /> Priority Listing
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  <span className="text-amber-400 font-bold">{PAYMENT_AMOUNT} SOL</span>
                  <span className="text-muted-foreground ml-1">· Priority review</span>
                </div>
              </button>
            </div>

            {/* Solana address notice */}
            <div className={`rounded-xl p-3 text-xs flex items-start gap-2 ${hasSolanaAddress ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-amber-500/10 border border-amber-500/20 text-amber-400'}`}>
              <Wallet className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div>
                {hasSolanaAddress ? (
                  <>
                    <span className="font-semibold">Wallet registered:</span>
                    <span className="font-mono ml-1 break-all text-emerald-300">{user.solana_address}</span>
                  </>
                ) : (
                  <>
                    <span className="font-semibold">Solana wallet required.</span>
                    <span className="text-amber-300 ml-1">Both free and paid listings require a registered Solana address. Go to your <span className="underline font-bold">Profile</span> to add one.</span>
                  </>
                )}
              </div>
            </div>

            {/* Requirements */}
            <div className="bg-secondary/50 rounded-xl p-3 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground mb-1">Listing Requirements</p>
              <ul className="space-y-0.5 list-disc list-inside">
                <li>Valid DexScreener pair URL or token address</li>
                <li>Accurate ticker and token name</li>
                <li>Project description (min. 20 chars)</li>
                <li>Website or X (Twitter) link</li>
                <li>Registered Solana wallet address (required for all listings)</li>
              </ul>
            </div>

            {/* Form Fields */}
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground font-medium block mb-1">Ticker *</label>
                  <input value={form.ticker} onChange={e => set('ticker', e.target.value)}
                    className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-orange-500/60"
                    placeholder="e.g. PEPE" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground font-medium block mb-1">Token Name</label>
                  <input value={form.name} onChange={e => set('name', e.target.value)}
                    className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-orange-500/60"
                    placeholder="e.g. Pepe Coin" />
                </div>
              </div>

              <div>
                <label className="text-xs text-muted-foreground font-medium block mb-1">DexScreener URL / Pair Address *</label>
                <input value={form.dexscreener_api} onChange={e => set('dexscreener_api', e.target.value)}
                  className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-orange-500/60"
                  placeholder="https://dexscreener.com/solana/..." />
              </div>

              <div>
                <label className="text-xs text-muted-foreground font-medium block mb-1">Description</label>
                <textarea value={form.description} onChange={e => set('description', e.target.value)}
                  rows={3}
                  className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-orange-500/60 resize-none"
                  placeholder="Tell us about your project..." />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground font-medium block mb-1">Website</label>
                  <input value={form.website_url} onChange={e => set('website_url', e.target.value)}
                    className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-orange-500/60"
                    placeholder="https://yourproject.com" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground font-medium block mb-1">X / Twitter</label>
                  <input value={form.twitter_url} onChange={e => set('twitter_url', e.target.value)}
                    className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-orange-500/60"
                    placeholder="https://x.com/yourtoken" />
                </div>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
              </div>
            )}

            <button
              onClick={handleNext}
              disabled={loading || !hasSolanaAddress}
              className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                listingType === 'paid'
                  ? 'bg-amber-500 hover:bg-amber-400 text-black'
                  : 'bg-orange-500 hover:bg-orange-400 text-black'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {listingType === 'paid' ? `Next: Send ${PAYMENT_AMOUNT} SOL →` : 'Submit for Free Review'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}