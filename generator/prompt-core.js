/* Shared by the page and the Cloudflare worker: turns menu choices (ids only) into the image prompt.
   Any id that is not in the options list is rejected, so no free text can reach the image model. */
function heroAllowed(opt, species) {
  if (opt.only && opt.only.indexOf(species) < 0) return false;
  if (opt.not && opt.not.indexOf(species) >= 0) return false;
  return true;
}

function heroFieldActive(field, species) {
  return !(field.not && field.not.indexOf(species) >= 0);
}

function heroPrompt(OPTIONS, choice) {
  var pick = {}, errors = [];
  var speciesField = OPTIONS.fields[0];
  var sp = null;
  speciesField.options.forEach(function (o) { if (o.id === choice.species) sp = o; });
  if (!sp) return { errors: ['species'] };
  OPTIONS.fields.forEach(function (f) {
    if (!heroFieldActive(f, sp.id)) return;
    var found = null;
    f.options.forEach(function (o) { if (o.id === choice[f.id] && heroAllowed(o, sp.id)) found = o; });
    if (!found) errors.push(f.id); else pick[f.id] = found;
  });
  if (errors.length) return { errors: errors };

  var looks = [pick.skin.text];
  if (pick.hair) looks.push(pick.hair.text.replace('{c}', pick.hairColour ? pick.hairColour.text : ''));
  if (pick.facialHair && pick.facialHair.text) looks.push(pick.facialHair.text);
  looks.push(pick.eyes.text);

  var prompt = OPTIONS.style + ' ' +
    'The character is ' + sp.text + ', ' + (/^[aeiou]/i.test(pick.age.text) ? 'an ' : 'a ') + pick.age.text + ' ' + pick.presentation.text + ', with ' +
    looks.slice(0, -1).join(', ') + ' and ' + looks[looks.length - 1] + '. ' +
    'The character is ' + pick['class'].text + '. ' +
    'They have ' + pick.expression.text + '. ' +
    'Behind them is ' + pick.background.text + '. ' +
    OPTIONS.closing;
  return { prompt: prompt.replace(/\s+/g, ' ').replace(/ ,/g, ','), errors: [] };
}

if (typeof module !== 'undefined') module.exports = { heroPrompt: heroPrompt, heroAllowed: heroAllowed, heroFieldActive: heroFieldActive };
