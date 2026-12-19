// Ready-made lists for common jobs. Each one brings its own columns, views, colour rules and reminders, and no items.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BrightdeskListsTemplates = api;
})(typeof window === 'undefined' ? globalThis : window, () => {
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
    }
  ];

  const find = id => all.find(template => template.id === id);
  function build(service, id, { title, description } = {}) {
    const template = find(id);
    if (!template) throw new Error('Choose one of the templates.');
    const { columns, views, rules, reminders, about } = template;
    return service.buildList({
      title: title || template.name,
      description: description ?? about,
      columns,
      views,
      rules,
      reminders
    });
  }

  return Object.freeze({ all: Object.freeze(all), find, build });
});
