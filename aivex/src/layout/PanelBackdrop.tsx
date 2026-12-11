import { motion } from "framer-motion";

export default function PanelBackdrop({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="fixed inset-0 z-40 bg-[rgba(0,0,0,0.25)]"
      onMouseDown={onClose}
    />
  );
}
