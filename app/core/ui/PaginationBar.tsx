import { Button, Group, NativeSelect, Paper, Text } from "@mantine/core";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PAGINATION_LIMITS } from "../constants";
import { useLocale } from "../i18n/LocaleContext";

export interface PaginationBarProps {
  page: number;
  pageSize: number;
  total: number;
  maxPage?: number;
  pageSizeOptions?: readonly number[];
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
}

export function PaginationBar({
  page,
  pageSize,
  total,
  maxPage = PAGINATION_LIMITS.MAX_PAGE,
  pageSizeOptions = PAGINATION_LIMITS.PAGE_SIZE_OPTIONS,
  onPageChange,
  onPageSizeChange,
}: PaginationBarProps) {
  const { t } = useLocale();
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.min(maxPage, Math.max(1, Math.ceil(total / safePageSize)));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const resolvedOptions = pageSizeOptions.includes(safePageSize)
    ? pageSizeOptions
    : [...pageSizeOptions, safePageSize].sort((a, b) => a - b);

  return (
    <Paper
      withBorder
      radius="md"
      px="md"
      py="xs"
      component="nav"
      aria-label="Pagination"
      data-testid="pagination-bar"
    >
      <Group justify="space-between" gap="sm" wrap="wrap">
        <Group gap="md" wrap="wrap">
          <Text size="xs" fw={500} c="dimmed" data-testid="pagination-total">
            {t.paginationTotal}:{" "}
            <Text component="strong" span fw={700} c="var(--mantine-color-text)">
              {total}
            </Text>
          </Text>

          {onPageSizeChange && (
            <Group gap="xs" wrap="nowrap">
              <Text component="span" size="xs" c="dimmed">
                {t.paginationPerPage}
              </Text>
              <NativeSelect
                size="xs"
                aria-label={t.paginationPerPage}
                value={String(safePageSize)}
                data={resolvedOptions.map((size) => String(size))}
                onChange={(event) => onPageSizeChange(Number(event.currentTarget.value))}
                w={72}
                rightSectionWidth={24}
                styles={{
                  wrapper: { position: "relative" },
                  input: { paddingRight: 26, appearance: "none" },
                  section: {
                    position: "absolute",
                    top: 0,
                    bottom: 0,
                    right: 0,
                    pointerEvents: "none",
                  },
                }}
              />
            </Group>
          )}
        </Group>

        <Group gap={6} wrap="wrap" justify="center">
          <Button
            type="button"
            variant="default"
            size="xs"
            disabled={currentPage <= 1}
            leftSection={<ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          >
            {t.paginationPrev}
          </Button>

          <Text
            size="xs"
            fw={600}
            ff="monospace"
            ta="center"
            miw={68}
            data-testid="pagination-page-indicator"
          >
            {t.paginationPage} {currentPage} / {totalPages}
          </Text>

          <Button
            type="button"
            variant="default"
            size="xs"
            disabled={currentPage >= totalPages}
            rightSection={<ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          >
            {t.paginationNext}
          </Button>
        </Group>
      </Group>
    </Paper>
  );
}
