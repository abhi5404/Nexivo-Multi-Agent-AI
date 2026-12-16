import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CalendarDays,
  Coins,
  CreditCard,
  Crown,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { createOrder } from "../features/createOrder";
import { verifyPayment } from "../features/verifyPayment";
import { setUserdata } from "../redux/userSlice";

const plans = [
  { id: "free", name: "Free", amount: 0, credits: 1000 },
  { id: "basic", name: "Basic", amount: 199, credits: 5000 },
  { id: "standard", name: "Standard", amount: 499, credits: 15000 },
  { id: "premium", name: "Premium", amount: 999, credits: 30000 },
];

const formatNumber = (value) =>
  new Intl.NumberFormat("en-IN").format(value);

const loadRazorpay = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve();
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Unable to load the payment checkout."));
    document.body.appendChild(script);
  });

function BillingDrawer({ open, onClose }) {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.user);
  const [loadingPlanId, setLoadingPlanId] = useState(null);
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutSuccess, setCheckoutSuccess] = useState("");
  const [pendingPayment, setPendingPayment] = useState(null);
  const planId = user?.plan?.toLowerCase() || "free";
  const currentPlan =
    plans.find((plan) => plan.id === planId) || plans[0];
  const currentPlanIndex = plans.findIndex(
    (plan) => plan.id === currentPlan.id,
  );
  const credits = Math.max(Number(user?.credits) || 0, 0);
  const totalCredits = Math.max(
    Number(user?.totalCredits ?? credits) || 0,
    credits,
  );
  const usedCredits = totalCredits - credits;
  const creditUsage = totalCredits
    ? Math.min((usedCredits / totalCredits) * 100, 100)
    : 0;
  const planExpiry = user?.planExpiry ? new Date(user.planExpiry) : null;
  const expiryLabel =
    planExpiry && !Number.isNaN(planExpiry.getTime())
      ? planExpiry.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "No expiry date";

  const handleUpgrade = async (plan) => {
    setLoadingPlanId(plan.id);
    setCheckoutError("");
    setCheckoutSuccess("");
    let paymentResponse;

    try {
      await loadRazorpay();
      const { order, keyId } = await createOrder({ plan: plan.id });

      if (!order?.id || !keyId) {
        throw new Error("The billing service returned an invalid order.");
      }

      paymentResponse = await new Promise((resolve, reject) => {
        const checkout = new window.Razorpay({
          key: keyId,
          amount: order.amount,
          currency: order.currency,
          name: "Nexivo",
          description: `${plan.name} plan`,
          order_id: order.id,
          prefill: {
            name: user?.name || "",
            email: user?.email || "",
          },
          theme: { color: "#6366f1" },
          handler: resolve,
          modal: {
            ondismiss: () =>
              reject(new Error("Checkout was closed before payment completed.")),
          },
        });

        checkout.on("payment.failed", ({ error }) => {
          reject(
            new Error(error?.description || "Payment could not be completed."),
          );
        });
        checkout.open();
      });

      setPendingPayment(paymentResponse);
      const data = await verifyPayment(paymentResponse);

      if (!data.user) {
        throw new Error(
          "Payment was verified, but your account details could not be refreshed.",
        );
      }

      dispatch(setUserdata(data.user));
      setPendingPayment(null);
      setCheckoutSuccess(`${plan.name} plan is now active.`);
    } catch (error) {
      console.error("Plan upgrade failed:", error);
      if (paymentResponse) {
        setPendingPayment(paymentResponse);
      }
      setCheckoutError(
        error.response?.data?.message ||
          error.message ||
          "Unable to complete the plan upgrade.",
      );
    } finally {
      setLoadingPlanId(null);
    }
  };

  const handleVerifyPendingPayment = async () => {
    if (!pendingPayment) {
      return;
    }

    setLoadingPlanId("verify");
    setCheckoutError("");

    try {
      const data = await verifyPayment(pendingPayment);

      if (!data.user) {
        throw new Error(
          "Payment was verified, but your account details could not be refreshed.",
        );
      }

      dispatch(setUserdata(data.user));
      setPendingPayment(null);
      setCheckoutSuccess(`${data.user.plan} plan is now active.`);
    } catch (error) {
      console.error("Payment verification retry failed:", error);
      setCheckoutError(
        error.response?.data?.message ||
          error.message ||
          "Unable to verify this payment.",
      );
    } finally {
      setLoadingPlanId(null);
    }
  };

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.button
            type="button"
            aria-label="Close billing drawer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[60] cursor-default border-0 bg-black/65 p-0 backdrop-blur-[2px]"
          />
          <motion.aside
            id="billing-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="billing-drawer-title"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.24, ease: "easeOut" }}
            className="app-billing-panel fixed inset-y-0 right-0 z-[61] flex h-screen w-full max-w-[420px] flex-col border-l border-white/[0.08] bg-[#0f1117] shadow-2xl shadow-black/50"
          >
            <header className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300 ring-1 ring-inset ring-indigo-400/20">
                  <CreditCard size={19} />
                </span>
                <div>
                  <h2
                    id="billing-drawer-title"
                    className="text-[15px] font-semibold tracking-tight text-slate-100"
                  >
                    Billing
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Plans &amp; credits
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close billing"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.03] text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                <X size={17} />
              </button>
            </header>

            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5">
              <section className="relative overflow-hidden rounded-2xl border border-indigo-400/15 bg-gradient-to-br from-indigo-500/[0.18] via-[#171a25] to-[#171a25] p-5">
                <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-indigo-400/10 blur-3xl" />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-400">
                      Current plan
                    </p>
                    <h3 className="mt-2 text-2xl font-semibold capitalize tracking-tight text-white">
                      {currentPlan.name}
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/[0.08] px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                    <Crown size={13} />
                    Active
                  </span>
                </div>

                <div className="relative mt-6 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-400">Credits available</p>
                    <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight text-white">
                      {formatNumber(credits)}
                    </p>
                  </div>
                  <span className="mb-1 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300 ring-1 ring-inset ring-amber-300/15">
                    <Coins size={19} />
                  </span>
                </div>

                <div className="relative mt-5">
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Credits used</span>
                    <span className="tabular-nums text-slate-300">
                      {formatNumber(usedCredits)} / {formatNumber(totalCredits)}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Credits used"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(creditUsage)}
                    className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]"
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-violet-400 transition-[width] duration-300"
                      style={{ width: `${creditUsage}%` }}
                    />
                  </div>
                </div>

                <div className="relative mt-5 flex items-center gap-2 border-t border-white/[0.08] pt-4 text-xs text-slate-400">
                  <CalendarDays size={14} className="text-slate-500" />
                  <span>Plan renews</span>
                  <span className="ml-auto font-medium text-slate-200">
                    {expiryLabel}
                  </span>
                </div>
              </section>

              <section>
                <div className="mb-3 flex items-end justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">
                      Plans &amp; credits
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Compare the plans available for your account.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {plans.map((plan) => {
                    const isCurrentPlan = plan.id === currentPlan.id;
                    const isUpgrade =
                      plans.findIndex((item) => item.id === plan.id) >
                      currentPlanIndex;

                    return (
                      <div
                        key={plan.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors ${
                          isCurrentPlan
                            ? "border-indigo-400/25 bg-indigo-500/[0.08]"
                            : "border-white/[0.07] bg-white/[0.02] hover:border-white/[0.12]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-slate-100">
                              {plan.name}
                            </p>
                            {isCurrentPlan && (
                              <span className="rounded-full bg-indigo-400/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-indigo-200">
                                Current
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            {formatNumber(plan.credits)} credits · 1 month
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <p className="text-right text-sm font-semibold tabular-nums text-slate-200">
                            {plan.amount === 0
                              ? "Free"
                              : `₹${formatNumber(plan.amount)}`}
                            {plan.amount > 0 && (
                              <span className="font-normal text-slate-500">
                                {" "}
                                / mo
                              </span>
                            )}
                          </p>
                          {isUpgrade && (
                            <button
                              type="button"
                              disabled={
                                loadingPlanId !== null || pendingPayment !== null
                              }
                              onClick={() => handleUpgrade(plan)}
                              aria-label={`Upgrade to ${plan.name}`}
                              className="rounded-lg border border-indigo-400/25 bg-indigo-500/15 px-3 py-2 text-xs font-semibold text-indigo-200 transition-colors hover:border-indigo-300/50 hover:bg-indigo-500/25 disabled:cursor-wait disabled:opacity-60"
                            >
                              {loadingPlanId === plan.id ? "Opening..." : "Upgrade"}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {checkoutError && (
                  <div
                    role="alert"
                    className="mt-3 rounded-lg border border-red-400/20 bg-red-400/[0.06] px-3 py-2 text-xs leading-relaxed text-red-200"
                  >
                    <p>{checkoutError}</p>
                    {pendingPayment && (
                      <button
                        type="button"
                        disabled={loadingPlanId !== null}
                        onClick={handleVerifyPendingPayment}
                        className="mt-2 rounded-md border border-red-300/20 px-2.5 py-1.5 font-semibold text-red-100 transition-colors hover:bg-red-300/10 disabled:cursor-wait disabled:opacity-60"
                      >
                        {loadingPlanId === "verify"
                          ? "Verifying..."
                          : "Retry verification"}
                      </button>
                    )}
                  </div>
                )}
                {checkoutSuccess && (
                  <p
                    role="status"
                    className="mt-3 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-2 text-xs leading-relaxed text-emerald-200"
                  >
                    {checkoutSuccess}
                  </p>
                )}
              </section>
            </div>

            <footer className="border-t border-white/[0.07] px-5 py-4">
              <p className="text-center text-[11px] leading-relaxed text-slate-500">
                Secure payments are processed by Razorpay.
              </p>
            </footer>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export default BillingDrawer;