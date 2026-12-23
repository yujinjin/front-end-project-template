<template>
    <div class="cms-table-column-number">{{ numberText }}</div>
</template>

<script setup>
import { computed } from "vue";
import { numberFormat } from "@js/utils/format";

/* global defineOptions */
defineOptions({ name: "table-column-number" });

const props = defineProps({
    value: { type: [String, Number], default: null },
    digit: { type: Number, default: 0 }
});

const numberText = computed(() => {
    if (props.value === null || props.value === undefined || String(props.value).trim() === "") {
        return "-";
    }
    return numberFormat(props.value, props.digit);
});
</script>
