// Ready-made lists for common jobs. Each one brings its own columns, views, colour rules and reminders, and examples when they are asked for.
((root, factory) => {
  const examples = typeof module === 'object' && module.exports ? require('./lists-examples') : root.BrightdeskListsExamples;
  const api = factory(examples);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BrightdeskListsTemplates = api;
})(typeof window === 'undefined' ? globalThis : window, examples => {
  'use strict';

  const choice = (id, name, ...options) => ({
    id,
    name,
    type: 'choice',
    options
  });
  const column = (id, name, type = 'text', more = {}) => ({
    id,
    name,
    type,
    ...more
  });
  const sum = (id, name, formula, result) => ({
    id,
    name,
    type: 'calculated',
    formula,
    result
  });
  const colour = (id, is, tone, value = '', whole = false) => ({
    column: id,
    is,
    tone,
    value,
    whole
  });
  const view = (name, kind, more = {}) => ({ name, kind, ...more });
  const remind = (id, before, time = '09:00') => ({ column: id, before, time });

  const all = [
    {
      id: 'progress',
      drawing: 'board',
      name: 'Work progress',
      about: 'Follow pieces of work from start to finish.',
      group: 'Work',
      more: 'Follow pieces of work from start to finish, with who does what and when it has to be ready.',
      inside: ['A board by progress and a view by person', 'Late work turns red, finished work green', 'A reminder one day before'],
      words: 'tasks tracker project',
      columns: [
        { name: 'Work' },
        choice('stage', 'Progress', 'Not started', 'In progress', 'Waiting', 'Completed'),
        choice('weight', 'Importance', 'High', 'Medium', 'Low'),
        column('who', 'Assigned to', 'person'),
        column('start', 'Start date', 'date'),
        column('due', 'Due date', 'date'),
        column('about', 'Details', 'memo')
      ],
      views: [view('By progress', 'board'), view('By person', 'items', { group: 'who' })],
      rules: [colour('due', 'late', 'red'), colour('stage', 'is', 'green', 'Completed')],
      reminders: [remind('due', 1)]
    },
    {
      id: 'issues',
      drawing: 'check',
      name: 'Problem tracker',
      about: 'Write down problems, who is on them and how they were fixed.',
      group: 'Work',
      more: 'Write down problems, who is on them, how bad they are and how they were fixed.',
      inside: ['A board from New to Fixed', 'Open problems in a view of their own', 'Critical problems turn red'],
      words: 'bugs tickets help desk',
      columns: [
        { name: 'Problem' },
        choice('stage', 'State', 'New', 'Looking into it', 'Fixed', 'Will not fix'),
        choice('weight', 'How bad', 'Critical', 'High', 'Medium', 'Low'),
        column('who', 'Assigned to', 'person'),
        column('found', 'Found on', 'date'),
        column('picture', 'Picture', 'picture'),
        column('about', 'What happens', 'memo'),
        column('answer', 'How it was fixed', 'memo')
      ],
      views: [
        view('Board', 'board'),
        view('Open problems', 'items', {
          filters: [{ column: 'stage', is: 'isNot', value: 'Fixed' }]
        })
      ],
      rules: [colour('weight', 'is', 'red', 'Critical'), colour('weight', 'is', 'amber', 'High'), colour('stage', 'is', 'green', 'Fixed')]
    },
    {
      id: 'stock',
      drawing: 'bucket',
      name: 'Stock and supplies',
      about: 'Know what you have, what it is worth and when to buy more.',
      group: 'Business',
      more: 'Know what you have, what it is worth and when to buy more.',
      inside: ['Worth and Buy more are worked out for you', 'A view of what to buy', 'A view with pictures'],
      words: 'inventory warehouse',
      columns: [
        { name: 'Product' },
        column('picture', 'Picture', 'picture'),
        column('code', 'Code'),
        column('count', 'In stock', 'number'),
        column('least', 'Order more below', 'number'),
        column('price', 'Unit price', 'currency'),
        sum('worth', 'Worth', '[In stock]*[Unit price]', 'currency'),
        sum('buy', 'Buy more', '[In stock]<[Order more below]', 'yesno'),
        column('place', 'Kept at', 'location'),
        column('from', 'Supplier')
      ],
      views: [
        view('Buy more', 'items', {
          filters: [{ column: 'buy', is: 'yes', value: '' }]
        }),
        view('With pictures', 'gallery')
      ],
      rules: [colour('buy', 'yes', 'amber', '', true)]
    },
    {
      id: 'things',
      drawing: 'computer',
      name: 'Equipment',
      about: 'Keep track of computers, tools and other things people borrow.',
      group: 'Business',
      more: 'Keep track of computers, tools and other things that people borrow.',
      inside: ['Who has it and when it is due back', 'What is available now', 'Colours for late and for being repaired'],
      words: 'assets equipment',
      columns: [
        { name: 'Thing' },
        column('picture', 'Picture', 'picture'),
        choice('kind', 'Kind', 'Computer', 'Phone', 'Screen', 'Tool', 'Vehicle', 'Furniture', 'Other'),
        choice('stage', 'State', 'Available', 'In use', 'Being repaired', 'Retired'),
        column('who', 'Used by', 'person'),
        column('code', 'Serial number'),
        column('bought', 'Bought on', 'date'),
        column('price', 'Price', 'currency'),
        column('back', 'Due back', 'date'),
        column('place', 'Kept at', 'location')
      ],
      views: [
        view('Available', 'items', {
          filters: [{ column: 'stage', is: 'is', value: 'Available' }]
        }),
        view('With pictures', 'gallery')
      ],
      rules: [colour('back', 'late', 'red'), colour('stage', 'is', 'green', 'Available'), colour('stage', 'is', 'amber', 'Being repaired')],
      reminders: [remind('back', 1)]
    },
    {
      id: 'contacts',
      drawing: 'people',
      name: 'Contacts',
      about: 'Names, numbers and addresses in one place.',
      group: 'People',
      more: 'Names, numbers and addresses in one place, with birthdays and notes.',
      inside: ['A view by kind and a view with cards', 'A reminder on birthdays'],
      words: 'address book customers',
      columns: [
        { name: 'Name' },
        column('work', 'Company'),
        column('role', 'Role'),
        column('phone', 'Phone'),
        column('email', 'Email'),
        column('place', 'Address', 'location'),
        choice('kind', 'Kind', 'Customer', 'Supplier', 'Partner', 'Friend', 'Other'),
        column('birthday', 'Next birthday', 'date'),
        column('about', 'Notes', 'memo')
      ],
      views: [view('By kind', 'items', { group: 'kind' }), view('Cards', 'gallery')],
      reminders: [remind('birthday', 0)]
    },
    {
      id: 'event',
      drawing: 'calendar',
      name: 'Event plan',
      about: 'Every session of an event: when, where and who speaks.',
      group: 'Events',
      more: 'Every session of an event: when, where and who speaks.',
      inside: ['A view by day and a calendar', 'Rooms, speakers and seats', 'Today stands out'],
      words: 'conference agenda itinerary',
      columns: [
        { name: 'Session' },
        column('day', 'Day', 'date'),
        column('from', 'Starts at'),
        column('to', 'Ends at'),
        column('place', 'Room', 'location'),
        column('who', 'Speaker', 'person'),
        choice('kind', 'Kind', 'Talk', 'Workshop', 'Meal', 'Break', 'Social'),
        column('seats', 'Seats', 'number'),
        column('about', 'About', 'memo')
      ],
      views: [
        view('By day', 'items', {
          group: 'day',
          sort: { column: 'from', direction: 'asc' }
        }),
        view('Calendar', 'calendar')
      ],
      rules: [colour('day', 'today', 'teal', '', true)],
      reminders: [remind('day', 1)]
    },
    {
      id: 'welcome',
      drawing: 'home',
      name: 'New starter',
      about: 'What a new person has to do and who helps them.',
      group: 'People',
      more: 'What a new person has to do in the first month, and who helps them.',
      inside: ['Steps from before the first day to the first month', 'What is still to do', 'Finished steps turn green'],
      words: 'onboarding employee',
      columns: [
        { name: 'Step' },
        choice('when', 'When', 'Before the first day', 'First day', 'First week', 'First month'),
        column('who', 'Who helps', 'person'),
        column('due', 'Do it by', 'date'),
        column('done', 'Finished', 'yesno'),
        column('about', 'How to do it', 'memo')
      ],
      views: [
        view('By time', 'items', { group: 'when' }),
        view('Still to do', 'items', {
          filters: [{ column: 'done', is: 'no', value: '' }]
        })
      ],
      rules: [colour('done', 'yes', 'green', '', true)]
    },
    {
      id: 'hiring',
      drawing: 'form',
      name: 'Hiring',
      about: 'Follow each person who applies, from first letter to offer.',
      group: 'People',
      more: 'Follow each person who applies, from the first letter to the offer.',
      inside: ['A board by stage and a calendar of interviews', 'Scores of 8 and more turn green', 'A reminder before each interview'],
      words: 'recruitment applicants jobs',
      columns: [
        { name: 'Applicant' },
        column('role', 'Job'),
        choice('stage', 'Stage', 'Applied', 'First call', 'Interview', 'Offer', 'Hired', 'Not this time'),
        column('who', 'Interviewer', 'person'),
        column('day', 'Interview on', 'date'),
        column('score', 'Score out of 10', 'number'),
        column('phone', 'Phone'),
        column('email', 'Email'),
        column('about', 'Notes', 'memo')
      ],
      views: [view('By stage', 'board'), view('Interviews', 'calendar')],
      rules: [colour('score', 'least', 'green', '8'), colour('stage', 'is', 'teal', 'Offer')],
      reminders: [remind('day', 1)]
    },
    {
      id: 'content',
      drawing: 'paper',
      name: 'Content plan',
      about: 'Plan posts, articles and videos, and when they come out.',
      group: 'Work',
      more: 'Plan posts, articles and videos, and see when they come out.',
      inside: ['A board by stage and a calendar', 'Late drafts turn red', 'A reminder two days before'],
      words: 'social media marketing',
      columns: [
        { name: 'Title' },
        choice('kind', 'Kind', 'Article', 'Post', 'Video', 'Newsletter', 'Podcast'),
        choice('stage', 'Stage', 'Idea', 'Writing', 'Checking', 'Ready', 'Published'),
        column('who', 'Author', 'person'),
        column('due', 'Draft due', 'date'),
        column('out', 'Comes out on', 'date'),
        column('picture', 'Picture', 'picture'),
        column('about', 'About', 'memo')
      ],
      views: [view('By stage', 'board'), view('Calendar', 'calendar')],
      rules: [colour('stage', 'is', 'green', 'Published'), colour('due', 'late', 'red')],
      reminders: [remind('due', 2)]
    },
    {
      id: 'travel',
      drawing: 'forward',
      name: 'Trips',
      about: 'Ask for, approve and add up the cost of trips.',
      group: 'Business',
      more: 'Ask for trips, approve them and add up what they cost.',
      inside: ['Days away and total cost are worked out for you', 'A calendar and a view by approval', 'Colours for approved and turned down'],
      words: 'trips expenses approval',
      columns: [
        { name: 'Trip' },
        column('who', 'Traveller', 'person'),
        column('place', 'Where to', 'location'),
        column('from', 'Leaves on', 'date'),
        column('to', 'Back on', 'date'),
        sum('days', 'Days away', 'IF(OR(ISBLANK([Leaves on]),ISBLANK([Back on])),"",[Back on]-[Leaves on]+1)', 'number'),
        column('fare', 'Travel cost', 'currency'),
        column('stay', 'Hotel cost', 'currency'),
        sum('total', 'Total cost', '[Travel cost]+[Hotel cost]', 'currency'),
        choice('stage', 'Approval', 'Asked for', 'Approved', 'Booked', 'Turned down')
      ],
      views: [view('Calendar', 'calendar'), view('By approval', 'board')],
      rules: [colour('stage', 'is', 'green', 'Approved'), colour('stage', 'is', 'red', 'Turned down')],
      reminders: [remind('from', 3)]
    },
    {
      id: 'costs',
      drawing: 'sum',
      name: 'Costs and bills',
      about: 'What was spent, on what, and what still has to be paid.',
      group: 'Business',
      more: 'What was spent, on what, and what still has to be paid.',
      inside: ['The amount with tax is worked out for you', 'Late bills turn red', 'What to pay, by date'],
      words: 'bills expenses invoices',
      columns: [
        { name: 'For' },
        choice('kind', 'Kind', 'Rent', 'Power and water', 'Phone and internet', 'Supplies', 'Travel', 'Wages', 'Other'),
        column('price', 'Amount', 'currency'),
        column('rate', 'Tax %', 'number'),
        sum('total', 'With tax', 'ROUND([Amount]*(1+[Tax %]/100),2)', 'currency'),
        column('due', 'Pay by', 'date'),
        column('paid', 'Paid', 'yesno'),
        sum('late', 'Late', 'AND(NOT([Paid]),[Pay by]<TODAY())', 'yesno'),
        column('picture', 'Receipt', 'picture')
      ],
      views: [
        view('To pay', 'items', {
          filters: [{ column: 'paid', is: 'no', value: '' }],
          sort: { column: 'due', direction: 'asc' }
        }),
        view('By kind', 'items', { group: 'kind' })
      ],
      rules: [colour('late', 'yes', 'red', '', true), colour('paid', 'yes', 'green')],
      reminders: [remind('due', 2)]
    },
    {
      id: 'risks',
      drawing: 'function',
      name: 'Risks',
      about: 'What could go wrong, how likely it is and what you do about it.',
      group: 'Work',
      more: 'What could go wrong, how likely it is and what you do about it.',
      inside: ['The score and the level are worked out for you', 'The worst risks come first', 'Red from 15 points, amber from 6'],
      words: 'project management',
      columns: [
        { name: 'Risk' },
        column('chance', 'Chance (1 to 5)', 'number'),
        column('harm', 'Harm (1 to 5)', 'number'),
        sum('score', 'Score', '[Chance (1 to 5)]*[Harm (1 to 5)]', 'number'),
        sum('level', 'Level', 'IF([Score]>=15,"High",IF([Score]>=6,"Medium","Low"))', 'text'),
        column('who', 'Owner', 'person'),
        choice('stage', 'State', 'Open', 'Being handled', 'Closed'),
        column('review', 'Look again on', 'date'),
        column('answer', 'What we do', 'memo')
      ],
      views: [
        view('Worst first', 'items', {
          sort: { column: 'score', direction: 'desc' }
        })
      ],
      rules: [colour('score', 'least', 'red', '15'), colour('score', 'least', 'amber', '6')],
      reminders: [remind('review', 0)]
    },
    {
      id: 'recipes',
      drawing: 'paper',
      name: 'Recipes',
      about: 'Dishes you want to cook again, with time, people and stars.',
      group: 'Home',
      more: 'Keep the dishes you like in one list, and find something for tonight in a moment.',
      inside: ['A view by meal and a view with pictures', 'A view with the quickest dishes first', 'Dishes with five stars turn green'],
      words: 'cooking food dinner kitchen',
      columns: [
        { name: 'Dish' },
        column('picture', 'Picture', 'picture'),
        choice('kind', 'Meal', 'Breakfast', 'Lunch', 'Dinner', 'Dessert', 'Snack'),
        column('minutes', 'Minutes', 'number'),
        column('people', 'For how many', 'number'),
        column('stars', 'Stars', 'number'),
        column('about', 'What you need', 'memo')
      ],
      views: [
        view('By meal', 'items', { group: 'kind' }),
        view('Quickest first', 'items', { sort: { column: 'minutes', direction: 'asc' } }),
        view('With pictures', 'gallery')
      ],
      rules: [colour('stars', 'least', 'green', '5')]
    },
    {
      id: 'gifts',
      drawing: 'home',
      name: 'Gift ideas',
      about: 'What to give, to whom and by when.',
      group: 'Home',
      more: 'Write down ideas for presents all year, and never miss a birthday.',
      inside: ['A board from idea to wrapped', 'A calendar of birthdays', 'A reminder ten days before'],
      words: 'birthday christmas presents family',
      columns: [
        { name: 'Gift' },
        column('who', 'For', 'person'),
        column('day', 'Give it on', 'date'),
        choice('why', 'Occasion', 'Birthday', 'Wedding', 'Holiday', 'Thank you', 'Just because'),
        column('price', 'Price', 'currency'),
        choice('stage', 'State', 'Idea', 'Ordered', 'At home', 'Wrapped'),
        column('about', 'Notes', 'memo')
      ],
      views: [view('By state', 'board'), view('Calendar', 'calendar')],
      rules: [colour('stage', 'is', 'green', 'Wrapped'), colour('day', 'late', 'red')],
      reminders: [remind('day', 10)]
    },
    {
      id: 'visitors',
      drawing: 'people',
      name: 'Visitors',
      about: 'Who visits, whom they see, and when they come and go.',
      group: 'Business',
      more: 'Know who is in the building today, whom they are visiting and who still has a badge.',
      inside: ['A view by day and a calendar', 'Who has a badge', 'Visitors of today stand out'],
      words: 'reception guests front desk sign in',
      columns: [
        { name: 'Visitor' },
        column('work', 'Company'),
        column('who', 'Visits', 'person'),
        column('day', 'Day', 'date'),
        column('from', 'Arrives at'),
        column('to', 'Leaves at'),
        column('badge', 'Has a badge', 'yesno'),
        column('about', 'Notes', 'memo')
      ],
      views: [
        view('By day', 'items', { group: 'day', sort: { column: 'from', direction: 'asc' } }),
        view('With a badge', 'items', { filters: [{ column: 'badge', is: 'yes', value: '' }] }),
        view('Calendar', 'calendar')
      ],
      rules: [colour('day', 'today', 'teal', '', true)]
    },
    // Its columns and examples come from the studio handbook in WordCraft (MIT, see THIRD_PARTY_NOTICES.md).
    {
      id: 'shared',
      drawing: 'computer',
      name: 'Shared equipment',
      about: 'What you own together, where it is and who looks after it.',
      group: 'Business',
      more: 'For a studio, a club or a team that owns things together: where each thing is, who looks after it and how to book it.',
      inside: ['Who looks after each thing', 'How to book it', 'What needs attention stands out'],
      words: 'studio club tools steward booking artcraft wordcraft',
      columns: [
        { name: 'Equipment' },
        column('place', 'Place'),
        column('who', 'Steward', 'person'),
        choice('booking', 'Booking', 'Sign-up sheet', '48 hours before', 'Calendar', 'First come'),
        choice('stage', 'State', 'Works', 'Needs attention', 'Out of order'),
        column('checked', 'Last checked', 'date'),
        column('about', 'Notes', 'memo')
      ],
      views: [view('By booking', 'board', { group: 'booking' }), view('Needs attention', 'items', { filters: [{ column: 'stage', is: 'isNot', value: 'Works' }] })],
      rules: [colour('stage', 'is', 'green', 'Works'), colour('stage', 'is', 'amber', 'Needs attention'), colour('stage', 'is', 'red', 'Out of order')]
    }
  ];

  const find = id => all.find(template => template.id === id);
  function build(service, id, { title, description, withExamples = false } = {}) {
    const template = find(id);
    if (!template) throw new Error('Choose one of the templates.');
    const { columns, views, rules, reminders, about } = template;
    const list = service.buildList({ title: title || template.name, description: description ?? about, columns, views, rules, reminders });
    if (!withExamples) return list;
    const full = service.addItems(list, examples.examplesFor(template));
    // An example never sets off a reminder, until somebody has changed it.
    for (const item of full.items) item.example = true;
    return full;
  }

  // What the New page shows. "source" is what a picture is compared with.
  const items = Object.freeze(all.map(({ id, name, group, more, inside, words }) => ({ id, name, group, about: more, inside, words, pictures: 1 })));
  const source = id => {
    const { group, more, inside, words, about, ...rest } = all.find(item => item.id === id);
    return { ...rest, examples: examples.ROWS[id] };
  };

  return Object.freeze({ all: Object.freeze(all), items, source, find, build });
});
