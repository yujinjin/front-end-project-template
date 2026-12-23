/*
 * 自定义全局组件插件入口
 */
import ActionBar from "./action-bar";
import CheckSelect from "./check-select";
import DataTable from "./data-table";
import DialogForm from "./dialog-form";
import ImgUpload from "./img-upload";
import InputField from "./input-field";
import InputForm from "./input-form";
import ImagePreview from "./image-preview";
import SearchField from "./search-field";
import SearchForm from "./search-form";
import SearchPage from "./search-page";
import SvgIcon from "./svg-icon";
import WebEditor from "./web-editor";

const components = [SvgIcon, CheckSelect, ImagePreview, ImgUpload, WebEditor, InputField, SearchField, InputForm, SearchForm, ActionBar, DataTable, DialogForm, SearchPage];

export { ActionBar, CheckSelect, DataTable, DialogForm, ImagePreview, ImgUpload, InputField, InputForm, SearchField, SearchForm, SearchPage, SvgIcon, WebEditor };

export default {
    install(app) {
        components.forEach(component => {
            app.component(component.name, component);
        });
    }
};
