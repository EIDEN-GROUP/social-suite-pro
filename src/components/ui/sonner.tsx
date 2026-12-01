import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

/** Twino toast: dark ink card, coral icon, white action, draining coral line (see .tw-sonner in styles.css). */
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group tw-sonner"
      position="bottom-center"
      duration={5000}
      toastOptions={{
        classNames: {
          toast:
            "group toast !relative !overflow-hidden !rounded-[12px] !border-0 !bg-ink !py-3 !pl-4 !pr-3 !text-white !shadow-[0_16px_36px_rgba(34,34,34,0.28)] !font-sans",
          title: "!text-[14px] !font-medium !text-white",
          description: "!text-[13px] !text-white/70",
          icon: "!text-coral",
          actionButton:
            "!h-9 !rounded-[10px] !bg-transparent !px-3 !text-[14px] !font-semibold !text-white hover:!bg-white/10",
          cancelButton: "!bg-white/10 !text-white",
          closeButton: "!border-0 !bg-white/10 !text-white",
          error: "[&_[data-icon]]:!text-[#FF8A73]",
          warning: "[&_[data-icon]]:!text-[#FFC94D]",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
