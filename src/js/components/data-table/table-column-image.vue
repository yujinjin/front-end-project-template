<template>
    <div class="cms-table-column-img">
        <div v-if="previewImgList.length === 0" class="no-image">没有图片</div>
        <image-preview v-for="(img, index) in previewImgList" v-else :key="`${img}_${index}`" :src="img" :width="50" :height="50" :preview-src-list="previewImgList" />
    </div>
</template>

<script setup>
import { computed } from "vue";

/* global defineOptions */
defineOptions({ name: "table-column-image" });

const props = defineProps({
    value: { type: [String, Array], default: null },
    separator: { type: String, default: null }
});

const previewImgList = computed(() => {
    if (!props.value) return [];
    if (Array.isArray(props.value)) return props.value;
    return props.separator ? props.value.split(props.separator).filter(Boolean) : [props.value];
});
</script>
