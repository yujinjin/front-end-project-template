<template>
    <i class="cms-icon" :style="{ color, fontSize: typeof size === 'number' || /^\d+$/.test(size) ? size + 'px' : size }">
        <svg v-if="value && typeof value === 'string'" class="svg-icon" aria-hidden="true">
            <use :xlink:href="'#icon-' + value" />
        </svg>
        <component :is="value" v-else-if="value" />
        <slot></slot>
    </i>
</template>
<script setup>
/* global defineOptions */
defineOptions({ name: "svg-icon" });

defineProps({
    value: { type: [String, Object], default: "" },
    color: { type: String, default: "" },
    size: { type: [String, Number], default: "" }
});
</script>
