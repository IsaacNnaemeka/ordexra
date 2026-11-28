import React, { useState } from "react";
import ItemSheet from "./ItemSheet";
import MenuList from "./MenuList";

export default function RestaurantMenu({ items, isOpen, addItem }) {
  const [selectedItem, setSelectedItem] = useState(null);
  return (
    <>
      {items.length === 0 ? (
        <p className="cs-empty">The menu is being updated. Please check back soon.</p>
      ) : (
        <MenuList items={items} isOpen={isOpen} onSelect={setSelectedItem} />
      )}
      <ItemSheet
        item={selectedItem}
        isOpen={isOpen}
        onClose={() => setSelectedItem(null)}
        onAdd={addItem}
      />
    </>
  );
}
