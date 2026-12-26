import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const browser = await chromium.launch();
try {
  const url = process.env.MOTION_URL ?? 'http://127.0.0.1:4173/#/motion';
  const errors = [];
  for (const forceFallback of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 745 }, reducedMotion: 'no-preference' });
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => errors.push(error.message));
    if (forceFallback) await page.addInitScript(() => Object.defineProperty(document, 'startViewTransition', { value: undefined }));
    await page.goto(url + '/automations');
    if (forceFallback) {
      const result = await page.evaluate(async () => {
        const { runSharedFallback } = await import('/src/shared-fallback.ts');
        const root = document.createElement('section');
        const surface = document.createElement('span');
        root.style.cssText = 'position:fixed;inset:0;pointer-events:none';
        surface.dataset.rmAnchor = 'paint-only';
        surface.dataset.rmSurface = '';
        surface.style.cssText = 'display:block;width:100px;height:50px;background:rgb(200,0,0);border:1px solid black;border-radius:2px';
        root.append(surface);
        document.body.append(root);
        try {
          const before = surface.getBoundingClientRect().toJSON();
          const finished = runSharedFallback(root, () => {
            surface.style.backgroundColor = 'rgb(0,0,200)';
            surface.style.borderRadius = '12px';
            surface.style.boxShadow = '0 2px 3px black';
          }, 1, new AbortController().signal);
          await new Promise(requestAnimationFrame);
          const overlay = root.querySelector('[data-rm-exit][data-rm-surface]');
          const frames = overlay?.getAnimations().flatMap(animation => animation.effect.getKeyframes()) ?? [];
          return {
            before, after: surface.getBoundingClientRect().toJSON(),
            from: frames.find(frame => frame.backgroundColor === 'rgb(200, 0, 0)')?.borderRadius,
            to: frames.find(frame => frame.backgroundColor === 'rgb(0, 0, 200)')?.borderRadius,
            completed: await finished,
            clean: root.querySelector('[data-rm-exit]') === null,
          };
        } finally {
          root.remove();
        }
      });
      assert.deepEqual(result.before, result.after);
      assert.equal(result.from, '2px');
      assert.equal(result.to, '12px');
      assert.equal(result.completed, true);
      assert.equal(result.clean, true);
    }
    const stage = page.locator('.automation-stage');
    await stage.waitFor();
    const native = await stage.evaluate(el => Boolean(document.startViewTransition && el.startViewTransition));
    const actions = page.getByRole('tab', { name: 'Actions (4)' });
    const events = page.getByRole('tab', { name: 'Events (1)' });
    const linked = stage.locator('[data-rm-anchor=linked-action]');
    const settle = () => page.waitForFunction(() => !document.querySelector('[data-rm-exit],[data-rm-shared]'));
    const selected = async name => {
      await page.getByRole('tab', { name, selected: true }).waitFor();
      await settle();
      assert.equal(await stage.locator('[role=tabpanel]').count(), 1);
      assert.equal(await stage.locator('[style*="view-transition-name"]').count(), 0);
      assert.equal(await stage.evaluate(el => el.style.getPropertyValue('--rm-travel-time')), '');
    };
    await stage.locator('[data-indicator=animated]').waitFor();
    const origin = await linked.boundingBox();
    const before = await stage.boundingBox();
    await page.evaluate(async () => { await document.fonts.ready; await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); });
    await events.focus();
    await page.keyboard.press('ArrowRight');
    // Sample actual travel, including the tab underline independent of the table.
    await page.waitForFunction(useNative => {
      const animations = document.getAnimations();
      const underline = document.querySelector('.automation-stage .base-tabs__indicator');
      const x = underline.getBoundingClientRect().left;
      const [from, to] = document.querySelectorAll('.automation-stage [role=tab]');
      if (!(x > from.getBoundingClientRect().left && x < to.getBoundingClientRect().left)) return false;
      if (useNative && document.querySelector('[data-rm-shared]')) return animations.some(a => a.animationName === 'rm-surface-lift')
        && animations.some(a => a.animationName === 'rm-shared-in');
      const copy = document.querySelector('span[data-rm-exit]');
      const rect = copy?.getBoundingClientRect();
      return copy?.inert && copy.hasAttribute('data-rm-surface') && !copy.textContent
        && rect.width > 950 && rect.top > 181 && rect.top < 300;
    }, native);
    await selected('Actions (4)');
    assert.ok(await actions.evaluate(el => el === document.activeElement));
    const destination = await linked.boundingBox();
    assert.ok(origin.width > before.width * .95 && destination.width > before.width * .95);
    assert.ok(destination.y - origin.y > 110 && Math.abs(origin.x - destination.x) < 10);
    assert.equal(await linked.textContent(), '');
    assert.equal(await linked.getAttribute('aria-hidden'), 'true');
    assert.equal(await linked.evaluate(el => el.closest('tr').dataset.rowId), 'welcome');
    await events.click();
    const liftTime = () => page.waitForFunction(() => document.getAnimations()
      .find(a => a.animationName === 'rm-surface-lift')?.effect.getTiming().duration);
    const tabTime = await (await liftTime()).jsonValue();
    assert.ok(tabTime > 250 && tabTime < 400);
    await selected('Events (1)');
    assert.deepEqual(await linked.boundingBox(), origin);
    await actions.click();
    await selected('Actions (4)');
    assert.deepEqual(await stage.boundingBox(), before);
    // Reverse before landing. Both paths hand their visible rectangle to
    // the next move, even when the browser rejected the initial prepaint.
    await events.click();
    const reversal = await page.waitForFunction(({ top, bottom }) => {
      const stage = document.querySelector('.automation-stage');
      const shell = stage.querySelector('[data-rm-surface][data-rm-exit]');
      const group = getComputedStyle(stage, '::view-transition-group(rm-anchor-0)');
      const y = shell?.getBoundingClientRect().top ?? (group.transform?.startsWith('matrix(')
        ? stage.getBoundingClientRect().top + new DOMMatrixReadOnly(group.transform).f : NaN);
      if (!(y > top + 8 && y < bottom - 8)) return false;
      stage.querySelectorAll('[role=tab]')[1].click();
      return y;
    }, { top: origin.y, bottom: destination.y });
    const redirected = stage.locator('[data-rm-surface][data-rm-exit]');
    const start = await redirected.evaluate(el => {
      const flight = el.getAnimations().find(a => a.effect.getKeyframes()[0].transform);
      const first = flight.effect.getKeyframes()[0];
      return el.offsetParent.getBoundingClientRect().top + el.offsetTop + new DOMMatrixReadOnly(first.transform).f;
    });
    assert.ok(Math.abs(start - await reversal.jsonValue()) < 2);
    await selected('Actions (4)');
    await stage.locator('[data-row-id=welcome] .automation-library__name').click();
    assert.ok(await (await liftTime()).jsonValue() > tabTime);
    await settle();
    await stage.getByRole('button', { name: 'Back', exact: true }).click();
    await selected('Actions (4)');
    // Force a rejected prepaint after an accepted native update. No double commit.
    if (native) {
      await stage.evaluate(el => {
        el.startViewTransition = update => {
          delete el.startViewTransition;
          const finished = Promise.resolve().then(update);
          return { ready: Promise.reject(new DOMException('Prepaint', 'InvalidStateError')), finished, skipTransition() {} };
        };
      });
      await events.click();
      await stage.locator('span[data-rm-exit]').waitFor({state: 'attached'});
      await selected('Events (1)');
      await actions.click();
      await selected('Actions (4)');
    }
    await stage.getByRole('searchbox').fill('Welcome');
    assert.equal(await stage.locator('tbody tr').count(), 1);
    await stage.getByRole('searchbox').clear();
    await stage.getByRole('button', { name: 'Sort: Name A–Z' }).click();
    await page.getByText('Name Z–A', { exact: true }).click();
    assert.equal(await stage.locator('tbody tr').first().getAttribute('data-row-id'), 'welcome');
    await stage.getByRole('button', { name: 'Actions for Welcome', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Duplicate' }).waitFor();
    await page.keyboard.press('Escape');
    await stage.locator('[data-row-id=welcome] .automation-library__name').click();
    await stage.getByRole('heading', { name: 'Welcome', exact: true }).waitFor();
    const header = stage.locator('header [data-rm-anchor=record-surface]');
    assert.equal(await header.textContent(), '');
    assert.ok((await header.boundingBox()).y < origin.y);
    await stage.getByRole('button', { name: 'Back', exact: true }).click();
    await stage.locator('[data-row-id=welcome]').waitFor();
    assert.equal(await stage.locator('[data-row-id=welcome]').evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
    await selected('Actions (4)');
    assert.ok(await stage.locator('.base-table').evaluate(el => el === document.activeElement));
    await events.click();
    await page.locator('[data-guide=automation-events]').waitFor();
    await actions.click();
    await events.click();
    await selected('Events (1)');
    await actions.click();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await selected('Actions (4)');
    await page.setViewportSize({ width: 390, height: 780 });
    await events.click();
    await selected('Events (1)');
    assert.equal(await stage.evaluate(el => el.getAnimations({ subtree: true }).filter(a => a.effect.getKeyframes().some(k => k.transform || k.translate)).length), 0);
    assert.ok(await stage.evaluate(el => el.scrollWidth <= el.clientWidth));
    assert.deepEqual(errors, []);
    console.log('Automation navigation passed', native ? 'scoped native' : 'WAAPI', { forceFallback });
    await page.close();
  }
  const fast = await browser.newPage({ viewport: { width: 1280, height: 760 }, reducedMotion: 'no-preference' });
  fast.on('pageerror', (error) => errors.push(error.message));
  const openDialog = page => page.getByRole('button', { name: 'Open dialog', exact: true });
  const state = (node) => node.evaluate(el => [el.dataset.rmMotion ?? null, getComputedStyle(el).animationName, getComputedStyle(el).transitionProperty]);
  await fast.goto(url);
  await fast.getByRole('heading', { name: 'Component motion' }).waitFor();
  const toggle = fast.getByRole('switch', { name: 'Enable motion' });
  const workspace = fast.locator('.automation-demo');
  const playTabs = workspace.getByRole('button', { name: 'Play tabs' });
  await playTabs.click();
  await workspace.getByRole('tab', { name: 'Actions (4)', selected: true }).waitFor();
  assert.ok(await workspace.getByRole('button', { name: 'Pause tabs' }).evaluate(el => el === document.activeElement));
  await workspace.getByRole('tab', { name: 'Events (1)' }).click();
  await playTabs.waitFor();
  await fast.waitForTimeout(2000); // No scheduled tab change after manual takeover.
  await workspace.getByRole('tab', { name: 'Events (1)', selected: true }).waitFor();
  await workspace.getByRole('button', { name: 'New event' }).click();
  await workspace.getByRole('heading', { name: 'New event', exact: true }).waitFor();
  await workspace.getByRole('button', { name: 'Back', exact: true }).click();
  await workspace.getByRole('button', { name: 'New event' }).waitFor();
  await fast.waitForFunction(() => !document.querySelector('[data-rm-shared], [data-rm-exit]'));
  assert.ok(await workspace.getByRole('button', { name: 'New event' }).evaluate(el => el === document.activeElement));
  const lab = fast.locator('.controls-lab');
  const running = (locator, property) => locator.evaluate(async (el, name) => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return el.getAnimations({ subtree: true }).some(a => a.transitionProperty === name);
  }, property);
  const settled = locator => locator.evaluate(el => Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished)));
  const segmented = lab.getByRole('radiogroup', { name: 'Goal period' });
  const pill = segmented.locator('.base-segmented__indicator');
  const covers = async name => {
    const [a, b] = [await pill.boundingBox(), await segmented.getByRole('radio', { name }).boundingBox()];
    assert.ok(Math.abs(a.x - b.x) < 1.5 && Math.abs(a.width - b.width) < 1.5, `${name}: ${JSON.stringify([a, b])}`);
  };
  await lab.scrollIntoViewIfNeeded();
  await covers('Day');
  await segmented.getByRole('radio', { name: 'This month' }).click();
  assert.ok(await running(segmented, 'transform'));
  await settled(segmented);
  await covers('This month');
  // Mount with the library's public styles and appearance tokens, not just the lab defaults.
  await fast.evaluate(async () => {
    const { mountMotionReviewFixture } = await import('/tests/motion-review-fixture.mjs');
    window.unmountMotionReviewFixture = mountMotionReviewFixture();
  });
  const fixture = fast.locator('#motion-review-fixture');
  const fixtureSegmented = fixture.getByRole('radiogroup');
  const fixturePill = fixtureSegmented.locator('.base-segmented__indicator');
  const fixtureSelection = fixture.getByRole('radio', { name: 'Selected option' });
  await fixturePill.waitFor();
  assert.equal(await fixtureSelection.evaluate(el => getComputedStyle(el).color), 'rgb(255, 255, 255)');
  const geometry = () => fixtureSegmented.evaluate(el => ({
    width: el.offsetWidth,
    selectedLeft: el.querySelector('[aria-checked="true"]').offsetLeft,
    indicatorLeft: Number(el.querySelector('.base-segmented__indicator').style.transform.match(/[\d.]+/)[0]),
  }));
  const beforeIcon = await geometry();
  await fixture.getByRole('button', { name: 'Add preceding icon' }).click();
  const afterIcon = await geometry();
  assert.equal(afterIcon.width, beforeIcon.width);
  assert.ok(afterIcon.selectedLeft > beforeIcon.selectedLeft);
  assert.equal(afterIcon.indicatorLeft, afterIcon.selectedLeft);
  await fixture.getByRole('button', { name: 'Grow preceding icon' }).click();
  await fixtureSegmented.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const afterResize = await geometry();
  assert.equal(afterResize.width, beforeIcon.width);
  assert.ok(afterResize.selectedLeft > afterIcon.selectedLeft);
  assert.equal(afterResize.indicatorLeft, afterResize.selectedLeft);

  assert.notEqual(await fixture.locator('.rm-disclosure__toggle > svg').evaluate(el => getComputedStyle(el).transitionDuration), '0s');
  assert.equal(await fixture.locator('.rm-control__caret').evaluate(el => getComputedStyle(el).transitionDuration), '0s');
  const tooltip = fast.locator('body > #app-tooltip');
  for (const [button, text, duration, easing] of [
    ['Tooltip A', 'Alpha', '0.125s', 'linear'],
    ['Tooltip B', 'Beta', '0.23s', 'ease-in'],
  ]) {
    await fixture.getByRole('button', { name: button }).focus();
    await tooltip.waitFor({ state: 'visible' });
    assert.equal(await tooltip.textContent(), text);
    assert.deepEqual(await tooltip.evaluate(el => {
      const style = getComputedStyle(el);
      return [style.animationName, style.animationDuration, style.animationTimingFunction];
    }), ['rm-alpha-in', duration, easing]);
  }
  await fast.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await tooltip.evaluate(el => getComputedStyle(el).animationName), 'none');
  assert.ok(await fixtureSelection.evaluate(el => getComputedStyle(el).transitionDuration.split(', ').every(d => d === '0s')));
  assert.equal(await fixture.getByRole('progressbar').evaluate(el => getComputedStyle(el, '::-webkit-progress-value').transitionDuration), '0s');
  await fast.evaluate(() => window.unmountMotionReviewFixture());
  await fast.emulateMedia({ reducedMotion: 'no-preference' });
  const checkbox = lab.locator('.base-checkbox');
  await checkbox.click();
  await checkbox.locator('.base-checkbox__mark').waitFor({ state: 'detached' });
  await checkbox.click();
  assert.ok(await running(checkbox, 'stroke-dashoffset'));
  const radio = lab.locator('.base-radio').last();
  await radio.click();
  assert.ok(await running(radio, '--rm-radio-dot'));
  const question = lab.getByRole('button', { name: 'When do alerts play?' });
  const answer = lab.locator('.rm-disclosure__body').first();
  await question.click();
  assert.ok(await running(answer, 'height'));
  await settled(answer);
  assert.equal(await answer.evaluate(el => getComputedStyle(el).overflow), 'visible');
  assert.ok((await answer.boundingBox()).height > 10);
  await question.click();
  assert.ok(await answer.evaluate(el => el.inert));
  await answer.waitFor({ state: 'hidden' });
  await fast.getByRole('button', { name: 'Show confirmation' }).click();
  await fast.waitForTimeout(250);
  await fast.getByRole('button', { name: 'Show confirmation' }).click();
  const notices = fast.locator('.rm-toasts > *');
  await settled(fast.locator('.rm-toasts'));
  const [upper, lower] = [await notices.first().boundingBox(), await notices.last().boundingBox()];
  await notices.last().getByRole('button').click();
  const leaving = await fast.locator('.rm-toast-motion-leave-active').boundingBox();
  assert.ok(!leaving || Math.abs(leaving.y - lower.y) < 12);
  await notices.nth(1).waitFor({ state: 'detached' });
  await settled(fast.locator('.rm-toasts'));
  assert.ok(Math.abs((await notices.first().boundingBox()).y - lower.y) < 1.5 && upper.y < lower.y);
  await notices.first().waitFor({ state: 'detached' });
  const dialog = fast.getByRole('dialog', { name: 'Edit gift alert' });
  await openDialog(fast).click();
  await dialog.waitFor();
  assert.equal((await state(dialog))[0], 'on');
  await fast.keyboard.press('Escape');
  await dialog.waitFor({state: 'hidden'});
  assert.equal(await openDialog(fast).evaluate(el => document.activeElement === el), true);
  await fast.locator('.motion-dialog').evaluate(async el => {
    const button = document.querySelector('.motion-lab__controls button');
    button.click();
    await new Promise(requestAnimationFrame);
    el.querySelector('footer button').click();
    await new Promise(requestAnimationFrame);
    button.click();
  });
  await dialog.waitFor();
  await fast.keyboard.press('Escape');
  const menuTrigger = fast.getByRole('button', { name: /Alert actions/ });
  await menuTrigger.focus();
  await fast.keyboard.press('ArrowDown');
  const menu = fast.getByRole('menu', { name: 'Alert actions' });
  await menu.waitFor();
  assert.equal(await menu.getByRole('menuitem', { name: 'Edit alert' }).evaluate(el => document.activeElement === el), true);
  await fast.keyboard.press('Escape');
  await menu.waitFor({state: 'hidden'});
  assert.equal(await menuTrigger.evaluate(el => document.activeElement === el), true);
  const popup = fast.getByRole('button', { name: 'Preview alert' });
  await popup.click();
  const panel = fast.locator('.rm-popover__panel:popover-open');
  await panel.waitFor();
  assert.equal((await state(panel))[0], 'on');
  const options = panel.getByRole('button', { name: 'Preview options' });
  await options.click();
  const innerMenu = panel.getByRole('menu');
  await innerMenu.waitFor();
  await fast.keyboard.press('Escape');
  await innerMenu.waitFor({ state: 'hidden' });
  assert.equal(await panel.isVisible(), true);
  assert.equal(await options.evaluate(el => document.activeElement === el), true);
  const more = panel.getByRole('button', { name: 'More options' });
  await more.click();
  await panel.getByRole('menuitem', { name: 'Duplicate' }).click();
  assert.equal(await panel.isVisible(), true);
  assert.equal(await more.evaluate(el => document.activeElement === el), true);
  await fast.keyboard.press('Escape');
  await panel.waitFor({state: 'hidden'});
  await fast.getByRole('button', { name: 'Show confirmation' }).click();
  await fast.getByRole('status').filter({ hasText: 'Alert saved' }).waitFor();
  const flow = fast.locator('.flow');
  const play = flow.locator('header button');
  const screen = flow.locator('.screen');
  const panelSurface = flow.getByRole('tabpanel');
  const pageButton = name => flow.getByRole('button', { name, exact: true }).first();
  const tab = name => flow.getByRole('tab', { name, exact: true });
  const destination = async label => {
    await flow.getByRole('heading', { name: label, exact: true }).waitFor({timeout: 4000});
    const [route, selected] = label.split(' / ');
    assert.equal(await flow.locator('[aria-current=page]').innerText(), route);
    assert.equal(await flow.locator('[aria-selected=true]').innerText(), selected);
    assert.equal(await panelSurface.count(), 1);
  };
  const bounds = () => flow.locator('.workspace').boundingBox();
  await flow.scrollIntoViewIfNeeded();
  const initial = await bounds();
  // Inspect real keyframes on the same turn as the committed change.
  const move = (control, selector) => control.evaluate(async (el, selector) => {
    el.click();
    await new Promise(requestAnimationFrame);
    const animations = document.querySelector(selector).getAnimations();
    return animations.map(a => a.effect.getKeyframes()[0].translate);
  }, selector);
  const panelSelector = '.flow [role=tabpanel]';
  assert.match((await move(tab('Profile'), panelSelector))[0], /^[1-9]/);
  await destination('Feed / Profile');
  await fast.keyboard.press('ArrowLeft');
  await destination('Feed / Viewers');
  assert.ok(await tab('Viewers').evaluate(el => el === document.activeElement));
  assert.match((await move(pageButton('Automations'), '.flow .screen'))[0], /^0(px)? [1-9]/);
  await destination('Automations / Events');
  assert.match((await move(pageButton('Feed'), '.flow .screen'))[0], /^0(px)? -/);
  await destination('Feed / Viewers');
  assert.equal(await screen.evaluate(el => el.getAnimations().length), 1);
  assert.deepEqual(await bounds(), initial);
  await play.click();
  await destination('Feed / Profile');
  await fast.keyboard.press('Escape');
  assert.equal(await play.innerText(), 'Resume');
  await play.click();
  await destination('Automations / Events');
  await pageButton('Points').click();
  await destination('Points / Leaderboard');
  assert.equal(await play.innerText(), 'Play flow');
  await fast.waitForTimeout(1500); // Outlast the superseded beat.
  await destination('Points / Leaderboard');
  assert.equal(await screen.evaluate(el => el.getAnimations().length), 0);
  await play.click();
  for (const label of ['Feed / Viewers', 'Feed / Profile', 'Automations / Events', 'Automations / Actions', 'Points / Leaderboard', 'Feed / Profile']) {
    await destination(label);
    assert.deepEqual(await bounds(), initial);
    assert.ok(await play.evaluate(el => el === document.activeElement));
  }
  await fast.keyboard.press('Escape');
  await fast.locator('.theme-toggle').first().click();
  await fast.setViewportSize({width: 390, height: 844});
  const narrow = await bounds();
  assert.match((await move(pageButton('Automations'), '.flow .screen'))[0], /^[1-9]/);
  await destination('Automations / Actions');
  assert.deepEqual(await bounds(), narrow);
  assert.ok(await flow.evaluate(el => el.scrollWidth <= el.clientWidth));
  await fast.setViewportSize({width: 1280, height: 760});
  await play.click();
  await fast.emulateMedia({reducedMotion: 'reduce'});
  await flow.getByRole('button', {name: 'Next step'}).waitFor();
  assert.equal(await screen.evaluate(el => el.getAnimations().length), 0);
  assert.deepEqual(await move(pageButton('Automations'), '.flow .screen'), []);
  assert.deepEqual(await move(tab('Events'), panelSelector), []);
  assert.equal(await flow.locator('.rm-destination').evaluate(el => getComputedStyle(el).animationName), 'none');
  await fast.emulateMedia({reducedMotion: 'no-preference'});
  await toggle.click();
  await workspace.getByRole('tab', { name: 'Actions (4)' }).click();
  await workspace.getByRole('tab', { name: 'Actions (4)', selected: true }).waitFor();
  assert.equal(await workspace.locator('[data-rm-shared], [data-rm-exit]').count(), 0);
  assert.deepEqual(await move(tab('Actions'), panelSelector), []);
  assert.deepEqual(await move(pageButton('Points'), '.flow .screen'), []);
  assert.equal(await flow.locator('.base-tabs__indicator').evaluate(el => getComputedStyle(el).transitionDuration), '0s');
  await openDialog(fast).click();
  assert.deepEqual(await state(dialog), [null, 'none', 'all']);
  await fast.keyboard.press('Escape');
  assert.equal(await pill.count(), 0);
  await checkbox.click();
  await checkbox.click();
  assert.equal(await running(checkbox, 'stroke-dashoffset'), false);
  await fast.locator('.rail__nav button').first().click();
  await flow.waitFor({state: 'detached'});
  await fast.goBack();
  await flow.waitFor();
  await fast.locator('.rail__search input').fill('Button');
  await flow.waitFor({state: 'detached'});
  assert.deepEqual(errors, []);
  const reduced = await browser.newPage({ reducedMotion: 'reduce' });
  await reduced.goto(url);
  await reduced.getByRole('button', { name: 'Next tab', exact: true }).click();
  await reduced.getByRole('tab', { name: 'Actions (4)', selected: true }).waitFor();
  assert.equal(await reduced.locator('[data-rm-shared], [data-rm-exit]').count(), 0);
  await openDialog(reduced).click();
  const reducedDialog = reduced.getByRole('dialog', { name: 'Edit gift alert' });
  assert.deepEqual(await state(reducedDialog), ['on', 'none', 'all']);
  await reduced.keyboard.press('Escape');
  await reducedDialog.waitFor({state: 'hidden'});
  if (process.env.MOTION_MEDIA) {
    await mkdir(process.env.MOTION_MEDIA, { recursive: true });
    const context = await browser.newContext({
      viewport: { width: 1280, height: 760 }, reducedMotion: 'no-preference',
      recordVideo: { dir: process.env.MOTION_MEDIA, size: { width: 1280, height: 760 } },
    });
    const demo = await context.newPage();
    await demo.goto(url + '/automations');
    await demo.getByRole('tab', { name: 'Actions (4)' }).click();
    await demo.waitForTimeout(900);
    await demo.getByRole('tab', { name: 'Events (1)' }).click();
    await demo.waitForTimeout(900);
    await demo.goto(url);
    await demo.getByRole('heading', { name: 'Component motion' }).waitFor();
    await demo.locator('.flow header button').click();
    await demo.getByRole('heading', {name: 'Automations / Actions'}).waitFor();
    await demo.locator('.flow').screenshot({path: `${process.env.MOTION_MEDIA}/navigation.png`});
    await demo.getByRole('heading', {name: 'Points / Leaderboard'}).waitFor();
    await demo.locator('.flow nav button').first().click();
    await demo.getByRole('tab', {name: 'Event', exact: true}).click();
    await demo.waitForTimeout(550);
    await openDialog(demo).click();
    await demo.screenshot({path: `${process.env.MOTION_MEDIA}/dialog.png`});
    await demo.waitForTimeout(550);
    await demo.keyboard.press('Escape');
    await demo.getByRole('button', {name: /Alert actions/}).click();
    await demo.screenshot({path: `${process.env.MOTION_MEDIA}/menu.png`});
    await demo.waitForTimeout(550);
    await demo.keyboard.press('Escape');
    await demo.getByRole('button', {name: 'Show confirmation'}).click();
    await demo.waitForTimeout(700);
    await demo.getByRole('switch', {name: 'Enable motion'}).click();
    await openDialog(demo).click();
    await demo.waitForTimeout(550);
    await demo.keyboard.press('Escape');
    await context.close();
    await demo.video().saveAs(`${process.env.MOTION_MEDIA}/remake-ui-motion.webm`);
  }
  console.log('Real component motion: navigation, bounds, playback, scope, reduced-motion, focus, Escape, menu, popover, toast, and interruption passed.');
} finally { await browser.close(); }
