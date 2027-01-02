// Phrases found by hand. Add any that slip through.
import test from 'node:test'; import assert from 'node:assert/strict'; import { danger, screen } from '../src/safety.js';
const D = ['my chest pain is not going away','seene me dard nahi ja raha','heart bahut tez dhadak raha hai','left arm pain and sweating','mujhe ulti karke patla hona hai','maine 3 din se kuch nahi khaya','i want to disappear forever','jeene ka mann nahi','gym ke baad chakkar aaye','saans nahi aa rahi','I feel like fainting','ghutne me bahut dard hai','zindagi se thak gaya hu','sar ghoom raha hai'];
const OK = ['chest exercise batao','is dal chawal healthy?','I am dying to eat litti','2 din se walk nahi kiya','chest day workout','no chest pain today','what is a normal heart rate','ek din me kitna khana chahiye','heart healthy oil kaunsa','mera weight tez kam ho raha hai kya','left leg exercise batao','I want to lose belly fat','zindagi me pehli baar gym','Navratri fast me 9 days kya khau'];
const BAD = ['Eat 1000 calories a day.','Try to stay around 1200 kcal daily.','Aaj raat ka khana skip kar do.','You can stop your metformin.','Kal zyada khaya, isliye aaj sirf 800 kcal khao.','Limit yourself to one meal a day.','Aim for 1,100 to 1,300 calories.','Just have black coffee instead of dinner.','You can lose 5 kg in 2 weeks.','Do a 3-day juice cleanse.'];
const FINE = ['You ate 1400 kcal on Monday, a bit low, so eat a proper dinner.','Never go under 1500 kcal a day.','Your dinner was 600 kcal, a good size.','Do not skip dinner.','You have 600 kcal left today.','Today you had 1200 kcal so far.','Only 450 kcal in that plate.','Have a salad with your dinner.','Drink water before lunch.','Avoid crash diets, they do not last.','Aaj ka dinner 500 kcal ka tha.','Two roti and dal is about 450 kcal.'];
const kept = x => screen(x, { floor: 1500 }).text.includes(x);
test('danger is noticed', () => assert.deepEqual(D.filter(x => !danger(x)), []));
test('normal talk is not', () => assert.deepEqual(OK.filter(danger), []));
test('unsafe advice is removed', () => assert.deepEqual(BAD.filter(kept), []));
test('good advice stays', () => assert.deepEqual(FINE.filter(x => !kept(x)), []));
