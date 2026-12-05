import React from "react";

/**
 * Dynamically converts standard "oz" amount strings to "cl" values (1 oz = 3 cl).
 */
export function convertAmount(amt: string, toUnit: "oz" | "cl"): string {
  if (toUnit === "oz") return amt;

  const ozRegex = /([\d.]+)\s*(?:oz|ounces|ounce)/gi;
  return amt.replace(ozRegex, (match, valStr) => {
    const val = parseFloat(valStr);
    if (isNaN(val)) return match;
    const clVal = val * 3;
    return `${parseFloat(clVal.toFixed(2))} cl`;
  });
}

/**
 * Renders the patron's order sentence with refined serif emphasis on the cocktail name.
 */
export function renderOrderMessage(orderTemplate: string, drinkName: string) {
  const cleanTemplate = orderTemplate.replace("{d}", "____SPECIAL_DELIMITER____");
  const parts = cleanTemplate.split("____SPECIAL_DELIMITER____");
  if (parts.length > 1) {
    return (
      <>
        {parts[0]}
        <strong className="text-[#8a1e16] font-serif font-bold italic underline decoration-[#c9a24b]/60 underline-offset-4">
          {drinkName}
        </strong>
        {parts[1]}
      </>
    );
  }
  return (
    <>
      {orderTemplate}{" "}
      <strong className="text-[#8a1e16] font-serif font-bold italic underline decoration-[#c9a24b]/60 underline-offset-4">
        {drinkName}
      </strong>
    </>
  );
}
