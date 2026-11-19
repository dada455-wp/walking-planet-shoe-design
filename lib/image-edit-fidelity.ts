/** Official Images API compatibility; unknown relay aliases must not be guessed.
 * https://developers.openai.com/api/reference/python/resources/images/methods/edit
 * gpt-image-2 always uses high fidelity and must omit input_fidelity.
 */
export function appendImageEditFidelity(form: FormData, model: string): void {
  if (model === 'gpt-image-1' || model === 'gpt-image-1.5') form.set('input_fidelity', 'high');
}
