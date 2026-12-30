import React from "react";
import {
  ActionIcon,
  Alert,
  Button,
  Divider,
  Drawer,
  Group,
  Paper,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { X } from "lucide-react";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { Product } from "~/core/schemas";
import { formatMoney } from "~/core/tenant/tenantHost";

export interface CartItem {
  product: Product;
  qty: number;
}

interface StorefrontCartDrawerProps {
  cartItems: CartItem[];
  cartTotal: number;
  customerName: string;
  customerEmail: string;
  checkingOut: boolean;
  error: string;
  accent: string;
  onClose: () => void;
  onRemoveItem: (productId: string) => void;
  onCustomerNameChange: (value: string) => void;
  onCustomerEmailChange: (value: string) => void;
  onSubmitCheckout: (e: React.FormEvent) => void;
}

export function StorefrontCartDrawer({
  cartItems,
  cartTotal,
  customerName,
  customerEmail,
  checkingOut,
  error,
  accent,
  onClose,
  onRemoveItem,
  onCustomerNameChange,
  onCustomerEmailChange,
  onSubmitCheckout,
}: StorefrontCartDrawerProps) {
  const { t } = useLocale();

  return (
    <Drawer
      opened
      onClose={onClose}
      position="right"
      size="md"
      title={t.cartLabel}
      closeButtonProps={{ "aria-label": t.actionCancel }}
      transitionProps={{ duration: 0 }}
      styles={{ body: { display: "flex", flexDirection: "column", height: "calc(100% - 60px)" } }}
    >
      <Stack gap="sm" className="flex-1 overflow-y-auto" pb="md">
        {cartItems.length === 0 ? (
          <Text size="sm" c="dimmed">
            {t.cartEmpty}
          </Text>
        ) : (
          cartItems.map(({ product, qty }) => (
            <Paper key={product.id} withBorder radius="md" p="sm">
              <Group justify="space-between" gap="sm" wrap="nowrap">
                <div className="min-w-0 flex-1">
                  <Text size="sm" fw={600} truncate>
                    {product.name}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {qty} × {formatMoney(product.price_cents, product.currency)}
                  </Text>
                </div>
                <ActionIcon
                  type="button"
                  color="red"
                  variant="subtle"
                  size="sm"
                  onClick={() => onRemoveItem(product.id)}
                  aria-label={`${t.cartRemoveItem} ${product.name}`}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </ActionIcon>
              </Group>
            </Paper>
          ))
        )}
      </Stack>

      {cartItems.length > 0 && (
        <form onSubmit={onSubmitCheckout}>
          <Divider mb="md" />
          <Stack gap="sm">
            <Group justify="space-between">
              <Text size="sm" fw={600}>
                {t.cartTotalLabel}
              </Text>
              <Text size="sm" fw={700} ff="monospace">
                {formatMoney(cartTotal)}
              </Text>
            </Group>

            <TextInput
              id="cart-customer-name"
              label={t.cartNameLabel}
              value={customerName}
              onChange={(e) => onCustomerNameChange(e.currentTarget.value)}
              placeholder={t.cartNamePlaceholder}
              required
              withAsterisk={false}
            />

            <TextInput
              id="cart-customer-email"
              type="email"
              label={t.cartEmailLabel}
              value={customerEmail}
              onChange={(e) => onCustomerEmailChange(e.currentTarget.value)}
              placeholder={t.cartEmailPlaceholder}
              required
              withAsterisk={false}
            />

            {error && (
              <Alert color="red" variant="light" p="xs">
                <Text size="xs">{error}</Text>
              </Alert>
            )}

            <Button
              type="submit"
              fullWidth
              loading={checkingOut}
              style={{ backgroundColor: accent, color: "#ffffff" }}
            >
              {t.proceedCheckout}
            </Button>
          </Stack>
        </form>
      )}
    </Drawer>
  );
}
