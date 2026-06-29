"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import styles from "./Modal.module.css";

const focusableElementsSelector = [
  "button:not([disabled])",
  "input:not([disabled])",
  "textarea:not([disabled])",
  "select:not([disabled])",
  "a[href]",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

export default function Modal({
  children,
  onClose,
  ariaLabel,
  ariaLabelledBy,
  initialFocusRef,
  returnFocusRef,
  overlayClassName = "",
  dialogClassName = "",
  closeOnBackdrop = true,
  onKeyDown,
}) {
  const dialogRef = useRef(null);
  const overlayRef = useRef(null);

  useEffect(() => {
    const returnFocusElement = returnFocusRef?.current;
    const overlayElement = overlayRef.current;
    const backgroundElements = [...document.body.children].filter(
      (element) =>
        element !== overlayElement &&
        !element.contains(overlayElement) &&
        element.tagName !== "SCRIPT",
    );
    const previousBackgroundState = backgroundElements.map((element) => ({
      element,
      inert: element.inert,
      ariaHidden: element.getAttribute("aria-hidden"),
    }));

    document.body.classList.add(styles.bodyLocked);
    backgroundElements.forEach((element) => {
      element.inert = true;
      element.setAttribute("aria-hidden", "true");
    });

    const focusFrame = requestAnimationFrame(() => {
      initialFocusRef?.current?.focus();
    });

    return () => {
      cancelAnimationFrame(focusFrame);
      document.body.classList.remove(styles.bodyLocked);
      previousBackgroundState.forEach(({ element, inert, ariaHidden }) => {
        element.inert = inert;

        if (ariaHidden === null) {
          element.removeAttribute("aria-hidden");
        } else {
          element.setAttribute("aria-hidden", ariaHidden);
        }
      });
      requestAnimationFrame(() => returnFocusElement?.focus());
    };
  }, [initialFocusRef, returnFocusRef]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      onKeyDown?.(event);

      if (event.defaultPrevented || event.key !== "Tab") {
        return;
      }

      const focusableElements = dialogRef.current?.querySelectorAll(
        focusableElementsSelector,
      );

      if (!focusableElements?.length) {
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === lastElement
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, onKeyDown]);

  const handleBackdropClick = (event) => {
    if (closeOnBackdrop && event.target === event.currentTarget) {
      onClose();
    }
  };

  return createPortal(
    <div
      ref={overlayRef}
      className={`${styles.overlay} ${overlayClassName}`}
      onClick={handleBackdropClick}
    >
      <section
        ref={dialogRef}
        className={dialogClassName}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
      >
        {children}
      </section>
    </div>,
    document.body,
  );
}
