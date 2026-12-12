import { handleForm } from '../_lib/handle.js';

export function onRequest(context) {
  return handleForm(context, 'testimonial');
}
