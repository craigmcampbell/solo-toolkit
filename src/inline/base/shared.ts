import { Menu, MenuItem } from 'obsidian';
import { SubMenuItem } from './types';

type MenuItemOption = {
  title: string;
  checked?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  subMenu?: MenuItemBlueprint[];
};

type MenuItemSeparator = '-';

type MenuItemBlueprint = MenuItemOption | MenuItemSeparator | undefined;

export const createMenu = (items: MenuItemBlueprint[]): Menu => {
  const menu = new Menu();

  for (const item of items) {
    if (item === '-') {
      menu.addSeparator();
    } else if (item) {
      menu.addItem(createItem(item));
    }
  }

  return menu;
};

const createItem = (item: MenuItemOption) => (menuItem: MenuItem) => {
  const subMenuItem = menuItem as SubMenuItem;
  subMenuItem.setTitle(item.title);

  if (item.checked) {
    subMenuItem.setChecked(item.checked);
  }
  if (item.disabled) {
    subMenuItem.setDisabled(item.disabled);
  }
  if (item.onClick) {
    subMenuItem.onClick(item.onClick);
  }

  if (item.subMenu) {
    const subMenu = subMenuItem.setSubmenu();
    for (const subItem of item.subMenu) {
      if (subItem === '-') {
        subMenu.addSeparator();
      } else if (subItem) {
        subMenu.addItem(createItem(subItem));
      }
    }
  }
};

export const KNOWN_COLORS = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink'];
