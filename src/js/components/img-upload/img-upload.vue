<template>
    <div class="cms-img-upload">
        <el-upload v-bind="uploadInnerProps" ref="uploadRef" v-model:file-list="fileList" :disabled="isDisabled">
            <template #default>
                <slot><el-button type="primary">点击上传</el-button></slot>
            </template>
            <template #tip>
                <div v-if="maxSize > 0" class="el-upload__tip">只能上传图片文件，且不超过{{ maxSize > 1024 ? numberFormat(maxSize / 1024, 1) + "M" : maxSize + "KB" }}</div>
            </template>
        </el-upload>
        <el-dialog v-model="isShowCropperDialog" class="cms-cropper-dialog" title="图片裁剪" :append-to-body="true" :close-on-click-modal="false" width="1000px">
            <div class="cms-cropper-panel">
                <div class="cropper-box">
                    <img ref="cropperImgRef" :src="cropperImg" />
                </div>
                <div class="preview-box">
                    <div class="tips-text">图片预览：</div>
                    <div ref="previewImgRef" class="preview-img-box"></div>
                </div>
            </div>
            <template #footer>
                <div class="dialog-footer">
                    <el-button @click="closeCroppDialog()">取消</el-button>
                    <el-button @click="resetCropper">复位</el-button>
                    <el-button @click="rotateCropper">旋转</el-button>
                    <el-button @click="changeDirectionCropper">换向</el-button>
                    <el-button type="primary" @click="saveCropper">确定</el-button>
                </div>
            </template>
        </el-dialog>
    </div>
</template>
<script setup>
import { ref, watch, nextTick, inject, computed } from "vue";
import { ElMessage, ElMessageBox, formItemContextKey, formContextKey, genFileId } from "element-plus";
import { numberFormat } from "@js/utils/format";
import Cropper from "cropperjs";
import "cropperjs/dist/cropper.css";
import commonAPI from "@api/common";
import logs from "@js/services/logs";

/* global defineOptions */
defineOptions({ name: "img-upload" });
const props = defineProps({
    // 上传属性配置选项，具体见（element-plus upload文档）
    uploadProps: {
        type: Object,
        default() {
            return {};
        }
    },
    // 图片裁剪的配置选项，具体见（cropperjs文档）, 如果需要裁剪一次只能上传一张图片
    cropperProps: {
        type: [Boolean, Object],
        default: false
    },
    // 上传图片的最大尺寸（单位KB）
    maxSize: {
        type: Number,
        default: 2048
    },
    // 图片上传函数，默认使用项目公共上传接口
    uploadRequest: {
        type: Function,
        default: file => commonAPI.uploadImage({ file })
    },
    // 分隔符，modelValue可能是多个图片的路径用"|"隔开的字符串
    separator: {
        type: String,
        default: "|"
    }
});

// 上传的组件的值
/* global defineModel */
const modelValue = defineModel({ type: [String, Array] });

// 当前elForm实例
const elForm = inject(formContextKey, {});

// 当前elFormItem实例
const elFormItem = inject(formItemContextKey, {});

// 上传组件内部属性
const uploadInnerProps = ref({});

// 当前文件上传列表
const fileList = ref([]);

// 是否显示裁剪弹窗
const isShowCropperDialog = ref(false);

const uploadRef = ref(null);

// 剪切图片ref
const cropperImgRef = ref(null);

// 预览图片ref
const previewImgRef = ref(null);

// 上传的图片地址
const cropperImg = ref("");

// 图片裁剪实例化对象
let cropperInstance;

// ModelValue的string格式，解决双向绑定时与fileList的值并不是同样的数据而产生的多次修改ModelValue值
let newModelValue = "";

// 剪切图片的方向
let directionCropper = false;

const isDisabled = computed(() => props.uploadProps?.disabled === true || (elForm?.disabled === true && props.uploadProps?.disabled !== false));

// 把当前modelValue转换成upload组件所用的文件格式列表
const generateFileList = function () {
    if (!props.modelValue) {
        fileList.value = [];
    } else if (Array.isArray(modelValue.value)) {
        fileList.value = modelValue.value.map(item => ({ name: item.substring(item.lastIndexOf("/") + 1), url: item }));
    } else if (uploadInnerProps.value.limit === 1) {
        fileList.value = [{ name: modelValue.value.substring(modelValue.value.lastIndexOf("/") + 1), url: modelValue.value }];
    } else {
        fileList.value = modelValue.value.split(props.separator).map(url => ({ name: url.substring(url.lastIndexOf("/") + 1), url }));
    }
};

// 显示剪切图片弹窗
const showCroppDialogHandle = async function () {
    isShowCropperDialog.value = true;
    await nextTick();
    if (cropperInstance) {
        cropperInstance.replace(cropperImg.value);
    } else {
        cropperInstance = new Cropper(
            cropperImgRef.value,
            Object.assign(
                {
                    viewMode: 1, // 0:无限制;1:将裁剪框限制为不超过画布的大小;2:限制最小画布尺寸以适应容器。如果画布和容器的比例不同，则最小画布将在其中一个维度中被额外的空格包围。3:限制最小画布尺寸以填充容器。如果画布和容器的比例不同，则容器将无法将整个画布适合其中一个尺寸。
                    aspectRatio: 1 / 1, // 默认比例
                    preview: previewImgRef.value, // 预览视图
                    guides: false, // 裁剪框的虚线(九宫格)
                    autoCropArea: 0.8, // 0-1之间的数值，定义自动剪裁区域的大小，默认0.8
                    movable: false, // 是否允许移动图片
                    dragCrop: true, // 是否允许移除当前的剪裁框，并通过拖动来新建一个剪裁框区域
                    cropBoxMovable: true, // 是否允许移动剪裁框
                    resizable: true, // 是否允许改变裁剪框的大小
                    zoomable: false, // 是否允许缩放图片大小
                    mouseWheelZoom: true, // 是否允许通过鼠标滚轮来缩放图片
                    touchDragZoom: true, // 是否允许通过触摸移动来缩放图片
                    rotatable: true // 是否允许旋转图片
                },
                props.cropperProps
            )
        );
    }
};

// 开始剪切操作
const startCroppHandle = async function (raw) {
    const imgFileReader = new FileReader();
    imgFileReader.onload = e => {
        cropperImg.value = e.target.result;
        showCroppDialogHandle();
    };
    imgFileReader.readAsDataURL(raw);
};

// 关闭裁剪弹窗
const closeCroppDialog = function () {
    if (cropperInstance) {
        cropperInstance.destroy();
    }
    isShowCropperDialog.value = false;
};

// 图片上传API
const imageUploadApi = async function (file) {
    const img = await props.uploadRequest(file);
    if (uploadInnerProps.value.limit === 1) {
        fileList.value = [{ name: img.substring(img.lastIndexOf("/")), url: img }];
    } else if (file.uid && fileList.value.some(item => item.uid === file.uid)) {
        const findFile = fileList.value.find(item => item.uid === file.uid);
        findFile.name = img.substring(img.lastIndexOf("/") + 1);
        findFile.url = img;
    } else {
        fileList.value.splice(0, 0, { name: img.substring(img.lastIndexOf("/") + 1), url: img });
    }
};

// 文件列表变化
const fileListChange = function () {
    if (Array.isArray(modelValue.value)) {
        newModelValue = JSON.stringify(fileList.value.map(item => item.url));
        modelValue.value = JSON.parse(newModelValue);
    } else {
        newModelValue = fileList.value.map(item => item.url).join(props.separator);
        modelValue.value = newModelValue;
    }
    elFormItem?.validate("change");
};

// 复位
const resetCropper = function () {
    cropperInstance?.reset();
};

// 旋转
const rotateCropper = function () {
    cropperInstance?.rotate(45);
};
// 换向
const changeDirectionCropper = function () {
    cropperInstance?.scaleX(directionCropper ? -1 : 1);
    directionCropper = !directionCropper;
};

// 保存剪切的图
const saveCropper = function () {
    try {
        cropperInstance.getCroppedCanvas().toBlob(async blob => {
            if (blob.size / 1024 > props.maxSize) {
                ElMessage.error("文件大小超出限制！");
                return;
            }
            await imageUploadApi(new File([blob], Date.now() + ".jpg", { type: "image/jpeg", lastModified: Date.now() }));
            fileListChange();
            closeCroppDialog();
        }, "image/jpeg");
    } catch (error) {
        logs.error(error);
    }
};

// 默认上传属性
const defaultUploadProps = {
    action: "", // 图片上传地址
    autoUpload: true, // 默认自动上传
    // 覆盖默认的 Xhr 行为，允许自行实现上传文件的请求
    httpRequest: function (options) {
        return imageUploadApi(options.file).then(() => {
            fileListChange();
            return;
        });
    },
    // 图片上传变化
    onChange: function (file, files) {
        if (props.cropperProps) {
            // 由于element plus upload组件上传之后会自动添加一个预览文件。
            // 这里是自定义实现的文件上传请求，所以必须是上传完文件之后才展示处理， 这里删除掉
            files.pop();
            startCroppHandle(file.raw);
        }
    },
    // 图片上传前操作
    beforeUpload: async function (file) {
        if (file.size / 1024 > props.maxSize) {
            ElMessage.error("文件大小超出限制！");
            return false;
        }
        return true;
    },
    // 文件超出个数限制时的钩子
    onExceed(files) {
        if (uploadInnerProps.value.limit > 1) {
            ElMessageBox.alert("您最多只能上传" + uploadInnerProps.value.limit + "个图片!", "上传图片", {
                confirmButtonText: "确定",
                type: "warning"
            });
        } else {
            uploadRef.value.clearFiles();
            const file = files[0];
            file.uid = genFileId();
            uploadRef.value.handleStart(file);
            if (uploadInnerProps.value.autoUpload !== false) {
                uploadRef.value.submit();
            }
        }
    },
    listType: "picture",
    onRemove: function (uploadFile, uploadFiles) {
        fileList.value = uploadFiles;
        fileListChange();
    },
    accept: "image/*",
    multiple: false
};

watch(
    () => [props.uploadProps, props.cropperProps],
    () => {
        uploadInnerProps.value = Object.assign({}, defaultUploadProps, props.uploadProps, {
            autoUpload: props.cropperProps || props.uploadProps?.autoUpload === false ? false : true,
            multiple: props.cropperProps || props.uploadProps?.multiple !== true ? false : true
        });
    },
    { immediate: true, deep: true }
);

watch(
    () => modelValue.value,
    value => {
        if ((!value && !newModelValue) || value === newModelValue || JSON.stringify(value) === newModelValue) {
            return;
        }
        generateFileList();
    },
    {
        immediate: true,
        deep: true
    }
);
</script>
