// Semantic UI, DataTables and the inline scripts in the Django templates use
// the global jQuery. Import this module before any of them.
import $ from 'jquery';

window.$ = $;
window.jQuery = $;

export default $;
